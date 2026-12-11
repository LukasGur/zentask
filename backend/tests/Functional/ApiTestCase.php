<?php

declare(strict_types=1);

namespace App\Tests\Functional;

use Doctrine\DBAL\Connection;
use League\OpenAPIValidation\PSR7\OperationAddress;
use League\OpenAPIValidation\PSR7\ResponseValidator;
use League\OpenAPIValidation\PSR7\ValidatorBuilder;
use Nyholm\Psr7\Factory\Psr17Factory;
use Symfony\Bridge\PsrHttpMessage\Factory\PsrHttpFactory;
use Symfony\Bundle\FrameworkBundle\KernelBrowser;
use Symfony\Bundle\FrameworkBundle\Test\WebTestCase;
use Symfony\Component\HttpFoundation\Response;

/**
 * Base class of the API tests.
 *
 * Every response that goes through api() is checked against
 * openapi/openapi.yaml. A test fails when the code and the documented contract
 * disagree, so the schema cannot drift from the implementation.
 */
abstract class ApiTestCase extends WebTestCase
{
    protected const string PASSWORD = 'correct-horse-battery';

    protected KernelBrowser $client;

    private static ?ResponseValidator $responseValidator = null;

    protected function setUp(): void
    {
        $this->client = static::createClient();
        static::getContainer()->get(Connection::class)->executeStatement('TRUNCATE users, todos CASCADE');
        // Login throttling counts failed attempts in this pool. Without the reset, one test could lock out the next one.
        static::getContainer()->get('cache.rate_limiter')->clear();
    }

    /**
     * Sends a JSON request. State-changing requests get a fresh CSRF token
     * unless $csrfToken says otherwise (false sends no token).
     *
     * @param array<string, mixed>|string|null $body an array is JSON-encoded, a string is sent as it is
     */
    protected function api(string $method, string $path, array|string|null $body = null, string|false|null $csrfToken = null): Response
    {
        $server = ['CONTENT_TYPE' => 'application/json', 'HTTP_ACCEPT' => 'application/json'];

        if (!\in_array($method, ['GET', 'HEAD'], true) && false !== $csrfToken) {
            $server['HTTP_X_CSRF_TOKEN'] = $csrfToken ?? $this->fetchCsrfToken();
        }

        $content = \is_array($body) ? json_encode($body, \JSON_THROW_ON_ERROR) : $body;
        $this->client->request($method, $path, server: $server, content: $content);

        $this->assertResponseMatchesOpenApi($method);

        return $this->client->getResponse();
    }

    protected function fetchCsrfToken(): string
    {
        $this->client->request('GET', '/api/auth/csrf-token');

        $token = $this->json()['csrfToken'] ?? null;
        self::assertIsString($token);

        return $token;
    }

    /**
     * @return array<mixed>
     */
    protected function json(): array
    {
        $content = (string) $this->client->getResponse()->getContent();

        return self::decodeObject($content);
    }

    /**
     * One field of every todo of the last list response, for example all titles.
     *
     * @return list<mixed>
     */
    protected function listed(string $field): array
    {
        $items = $this->json()['items'] ?? null;
        self::assertIsArray($items);

        return array_column($items, $field);
    }

    protected function register(string $username = 'Anette'): void
    {
        $this->api('POST', '/api/auth/register', ['username' => $username, 'password' => self::PASSWORD]);
        self::assertResponseStatusCodeSame(201);
    }

    protected function login(string $username = 'Anette', string $password = self::PASSWORD): Response
    {
        return $this->api('POST', '/api/auth/login', ['username' => $username, 'password' => $password]);
    }

    /** Drops the session cookie: the next request comes from "another browser". */
    protected function forgetSession(): void
    {
        $this->client->getCookieJar()->clear();
    }

    /**
     * @return array<mixed>
     */
    protected function createTodo(string $title = 'Write tests', ?string $description = null): array
    {
        $this->api('POST', '/api/todos', ['title' => $title, 'description' => $description]);
        self::assertResponseStatusCodeSame(201);

        return $this->json();
    }

    protected static function assertProblem(int $status, string $code, Response $response): void
    {
        self::assertSame($status, $response->getStatusCode());
        self::assertSame('application/problem+json', $response->headers->get('Content-Type'));
        $body = self::decodeObject((string) $response->getContent());
        self::assertSame($code, $body['code'] ?? null);
        self::assertSame($status, $body['status'] ?? null);
    }

    /**
     * @return array<mixed>
     */
    private static function decodeObject(string $json): array
    {
        $data = json_decode($json, true, flags: \JSON_THROW_ON_ERROR);
        self::assertIsArray($data);

        return $data;
    }

    /**
     * @return array<mixed> field => message
     */
    protected function violations(): array
    {
        $violations = $this->json()['violations'] ?? [];
        self::assertIsArray($violations);

        return array_column($violations, 'message', 'field');
    }

    private function assertResponseMatchesOpenApi(string $method): void
    {
        // The route path of Symfony ("/api/todos/{key}") is the path template of the OpenAPI document.
        $routeName = $this->client->getRequest()->attributes->get('_route');
        if (null === $routeName) {
            return; // No route matched (404 for an unknown URL): nothing documented to compare with.
        }
        self::assertIsString($routeName);

        $route = static::getContainer()->get('router')->getRouteCollection()->get($routeName);
        self::assertNotNull($route);

        $contract = $_SERVER['OPENAPI_SPEC'] ?? \dirname(__DIR__, 3).'/openapi/openapi.yaml';
        self::assertIsString($contract);

        self::$responseValidator ??= (new ValidatorBuilder())
            ->fromYamlFile($contract)
            ->getResponseValidator();

        $psr17 = new Psr17Factory();
        $psrResponse = (new PsrHttpFactory($psr17, $psr17, $psr17, $psr17))->createResponse($this->client->getResponse());

        try {
            self::$responseValidator->validate(new OperationAddress($route->getPath(), strtolower($method)), $psrResponse);
        } catch (\Throwable $e) {
            $reason = $e->getPrevious()?->getMessage() ?? '';
            self::fail(\sprintf("%s %s: the response does not match openapi.yaml.\n%s %s\nBody: %s", $method, $route->getPath(), $e->getMessage(), $reason, $this->client->getResponse()->getContent()));
        }
    }
}

<?php

declare(strict_types=1);

namespace App\Tests\Functional;

final class CsrfTest extends ApiTestCase
{
    public function testStateChangingRequestWithoutTokenIsRejected(): void
    {
        $this->register();

        $response = $this->api('POST', '/api/todos', ['title' => 'Forged'], csrfToken: false);

        self::assertProblem(403, 'csrf_token_invalid', $response);
        $this->api('GET', '/api/todos');
        self::assertSame([], $this->json()['items']);
    }

    public function testWrongTokenIsRejected(): void
    {
        $this->register();

        $response = $this->api('DELETE', '/api/todos/ZEN00001', csrfToken: 'not-the-token');

        self::assertProblem(403, 'csrf_token_invalid', $response);
    }

    public function testLoginAndRegisterAreProtectedToo(): void
    {
        $body = ['username' => 'Anette', 'password' => self::PASSWORD];

        self::assertProblem(403, 'csrf_token_invalid', $this->api('POST', '/api/auth/register', $body, csrfToken: false));
        self::assertProblem(403, 'csrf_token_invalid', $this->api('POST', '/api/auth/login', $body, csrfToken: false));
        self::assertProblem(403, 'csrf_token_invalid', $this->api('POST', '/api/auth/logout', csrfToken: false));
    }

    public function testTokenOfAnotherSessionIsRejected(): void
    {
        $foreignToken = $this->fetchCsrfToken();
        $this->forgetSession();
        $this->register();

        $response = $this->api('POST', '/api/todos', ['title' => 'Forged'], csrfToken: $foreignToken);

        self::assertProblem(403, 'csrf_token_invalid', $response);
    }

    public function testTokenChangesOnLogin(): void
    {
        $this->register();
        $this->api('POST', '/api/auth/logout');

        $anonymousToken = $this->fetchCsrfToken();
        $this->api('POST', '/api/auth/login', ['username' => 'Anette', 'password' => self::PASSWORD], csrfToken: $anonymousToken);
        self::assertResponseIsSuccessful();

        $response = $this->api('POST', '/api/todos', ['title' => 'Old token'], csrfToken: $anonymousToken);
        self::assertProblem(403, 'csrf_token_invalid', $response);
    }

    public function testReadRequestsNeedNoToken(): void
    {
        $this->register();

        $this->client->request('GET', '/api/todos');

        self::assertResponseIsSuccessful();
    }
}

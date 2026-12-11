<?php

declare(strict_types=1);

namespace App\Tests\Functional;

use App\Repository\UserRepository;

final class AuthTest extends ApiTestCase
{
    public function testRegisterCreatesAccountAndLogsIn(): void
    {
        $this->api('POST', '/api/auth/register', ['username' => 'Anette', 'password' => self::PASSWORD]);

        self::assertResponseStatusCodeSame(201);
        self::assertSame(['username' => 'Anette'], $this->json());

        $this->api('GET', '/api/auth/me');
        self::assertResponseIsSuccessful();
        self::assertSame(['username' => 'Anette'], $this->json());
    }

    public function testPasswordIsStoredHashed(): void
    {
        $this->register();

        $user = static::getContainer()->get(UserRepository::class)->loadUserByIdentifier('anette');
        self::assertNotNull($user);
        self::assertNotSame(self::PASSWORD, $user->getPassword());
        self::assertTrue(password_verify(self::PASSWORD, $user->getPassword()));
    }

    public function testUsernameIsUniqueIgnoringCase(): void
    {
        $this->register('Anette');
        $this->forgetSession();

        $response = $this->api('POST', '/api/auth/register', ['username' => 'ANETTE', 'password' => self::PASSWORD]);

        self::assertProblem(422, 'validation_failed', $response);
        self::assertSame(['username' => 'This username is already taken.'], $this->violations());
    }

    public function testRegisterValidatesInput(): void
    {
        $response = $this->api('POST', '/api/auth/register', ['username' => 'a b', 'password' => 'short']);

        self::assertProblem(422, 'validation_failed', $response);
        self::assertSame(['username', 'password'], array_keys($this->violations()));
    }

    public function testRegisterWithEmptyBodyReportsBothFields(): void
    {
        $response = $this->api('POST', '/api/auth/register', []);

        self::assertProblem(422, 'validation_failed', $response);
        self::assertSame(
            ['username' => 'Enter a username.', 'password' => 'Enter a password.'],
            $this->violations(),
        );
    }

    public function testLoginIgnoresUsernameCase(): void
    {
        $this->register('Anette');
        $this->forgetSession();

        $this->login('aNeTtE');

        self::assertResponseIsSuccessful();
        self::assertSame(['username' => 'Anette'], $this->json());
    }

    public function testLoginWithWrongPasswordFails(): void
    {
        $this->register();
        $this->forgetSession();

        self::assertProblem(401, 'invalid_credentials', $this->login(password: 'wrong-password'));

        self::assertProblem(401, 'unauthenticated', $this->api('GET', '/api/auth/me'));
    }

    public function testLoginWithNonJsonBodyIsClientError(): void
    {
        $this->register();
        $this->forgetSession();

        $this->client->request('POST', '/api/auth/login', ['username' => 'Anette', 'password' => self::PASSWORD], server: [
            'HTTP_X_CSRF_TOKEN' => $this->fetchCsrfToken(),
        ]);

        self::assertProblem(415, 'unsupported_media_type', $this->client->getResponse());
    }

    public function testWrongPasswordAndUnknownUserGetSameResponse(): void
    {
        $this->register('Anette');
        $this->forgetSession();

        $wrongPassword = $this->login('Anette', 'wrong-password')->getContent();
        $unknownUser = $this->login('nobody', 'wrong-password')->getContent();

        self::assertSame($wrongPassword, $unknownUser);
    }

    public function testLoginIsThrottledAfterFiveFailures(): void
    {
        $this->register();
        $this->forgetSession();

        for ($attempt = 1; $attempt <= 5; ++$attempt) {
            self::assertProblem(401, 'invalid_credentials', $this->login(password: 'wrong-password'));
        }

        // The sixth attempt is refused even with the right password.
        self::assertProblem(429, 'too_many_attempts', $this->login());
    }

    public function testRegistrationIsLimitedPerAddress(): void
    {
        // The limit of the test environment is 5 per hour, see config/packages/rate_limiter.yaml.
        foreach (['One', 'Two', 'Three', 'Four', 'Five'] as $username) {
            $this->forgetSession();
            $this->register($username);
        }

        $this->forgetSession();
        $response = $this->api('POST', '/api/auth/register', ['username' => 'Six', 'password' => self::PASSWORD]);

        self::assertProblem(429, 'too_many_attempts', $response);
        self::assertTrue($response->headers->has('Retry-After'));
    }

    public function testLoginChangesSessionId(): void
    {
        $this->register();
        $this->api('POST', '/api/auth/logout');

        $this->fetchCsrfToken();
        // "MOCKSESSID" is the cookie of Symfony's test session storage. The real cookie name
        // and its HttpOnly/SameSite flags are checked against the running server in e2e/api.spec.ts.
        $before = $this->client->getCookieJar()->get('MOCKSESSID')?->getValue();
        $this->login();
        $after = $this->client->getCookieJar()->get('MOCKSESSID')?->getValue();

        self::assertNotNull($before);
        self::assertNotSame($before, $after, 'A fixed session ID would allow session fixation.');
    }

    public function testLogoutEndsSession(): void
    {
        $this->register();

        $this->api('POST', '/api/auth/logout');
        self::assertResponseStatusCodeSame(204);

        self::assertProblem(401, 'unauthenticated', $this->api('GET', '/api/auth/me'));
    }

    public function testLogoutIsNotReachableWithGet(): void
    {
        $this->register();

        $this->client->request('GET', '/api/auth/logout');
        self::assertResponseStatusCodeSame(405);

        $this->api('GET', '/api/auth/me');
        self::assertResponseIsSuccessful();
    }

    public function testMeRequiresLogin(): void
    {
        self::assertProblem(401, 'unauthenticated', $this->api('GET', '/api/auth/me'));
    }
}

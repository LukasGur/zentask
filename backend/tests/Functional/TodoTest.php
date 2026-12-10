<?php

declare(strict_types=1);

namespace App\Tests\Functional;

final class TodoTest extends ApiTestCase
{
    public function testCreateReturnsTodoWithFirstKey(): void
    {
        $this->register();

        $response = $this->api('POST', '/api/todos', ['title' => '  Meeting with Isabelle  ', 'description' => 'Bring the notes.']);

        self::assertSame(201, $response->getStatusCode());
        self::assertSame('/api/todos/ZEN00001', $response->headers->get('Location'));
        $todo = $this->json();
        self::assertSame('ZEN00001', $todo['key']);
        self::assertSame('Meeting with Isabelle', $todo['title'], 'The title is trimmed.');
        self::assertSame('Bring the notes.', $todo['description']);
        self::assertFalse($todo['completed']);
        self::assertNull($todo['completedAt']);
    }

    public function testKeysAreSequentialPerUser(): void
    {
        $this->register('Anette');
        self::assertSame('ZEN00001', $this->createTodo()['key']);
        self::assertSame('ZEN00002', $this->createTodo()['key']);
        self::assertSame('ZEN00003', $this->createTodo()['key']);

        $this->forgetSession();
        $this->register('Eddie');
        self::assertSame('ZEN00001', $this->createTodo()['key'], 'Every user has their own sequence.');
    }

    public function testKeyOfDeletedTodoIsNeverReused(): void
    {
        $this->register();
        $this->createTodo();
        $this->createTodo();

        $this->api('DELETE', '/api/todos/ZEN00002');
        self::assertResponseStatusCodeSame(204);
        self::assertSame('ZEN00003', $this->createTodo()['key'], 'Deleting the newest todo must not free its key.');

        $this->api('DELETE', '/api/todos/ZEN00001');
        $this->api('DELETE', '/api/todos/ZEN00003');
        self::assertSame('ZEN00004', $this->createTodo()['key'], 'An empty list must not restart the sequence.');
    }

    public function testListReturnsOwnTodosInKeyOrder(): void
    {
        $this->register('Anette');
        $this->createTodo('First');
        $this->createTodo('Second');

        $this->forgetSession();
        $this->register('Eddie');
        $this->createTodo('Eddie only');

        $this->api('GET', '/api/todos');
        self::assertSame(['Eddie only'], array_column($this->json()['items'], 'title'));

        $this->forgetSession();
        $this->login('Anette');
        $this->api('GET', '/api/todos');
        self::assertSame(['First', 'Second'], array_column($this->json()['items'], 'title'));
    }

    public function testUserCannotReadOrChangeTodoOfAnotherUser(): void
    {
        $this->register('Anette');
        $this->createTodo('Private');
        $this->createTodo('Also private');

        $this->forgetSession();
        $this->register('Eddie');

        // Eddie has no ZEN00002. Anette has one. The answer is the same as for a key nobody has.
        self::assertProblem(404, 'not_found', $this->api('GET', '/api/todos/ZEN00002'));
        self::assertProblem(404, 'not_found', $this->api('PATCH', '/api/todos/ZEN00002', ['title' => 'Hacked']));
        self::assertProblem(404, 'not_found', $this->api('DELETE', '/api/todos/ZEN00002'));

        // Eddie's own ZEN00001 is a different todo than Anette's ZEN00001.
        $this->createTodo('Eddie only');
        $this->api('PATCH', '/api/todos/ZEN00001', ['title' => 'Changed by Eddie', 'completed' => true]);
        $this->api('DELETE', '/api/todos/ZEN00001');

        $this->forgetSession();
        $this->login('Anette');
        $this->api('GET', '/api/todos');
        self::assertSame(['Private', 'Also private'], array_column($this->json()['items'], 'title'));
        self::assertSame([false, false], array_column($this->json()['items'], 'completed'));
    }

    public function testGetReturnsOneTodo(): void
    {
        $this->register();
        $this->createTodo('Lunch with Eddie');

        $this->api('GET', '/api/todos/ZEN00001');

        self::assertResponseIsSuccessful();
        self::assertSame('Lunch with Eddie', $this->json()['title']);
    }

    public function testPatchChangesOnlySentFields(): void
    {
        $this->register();
        $this->createTodo('Old title', 'Old description');

        $this->api('PATCH', '/api/todos/ZEN00001', ['title' => 'New title']);

        self::assertResponseIsSuccessful();
        self::assertSame('New title', $this->json()['title']);
        self::assertSame('Old description', $this->json()['description']);
        self::assertFalse($this->json()['completed']);
    }

    public function testEmptyDescriptionRemovesDescription(): void
    {
        $this->register();
        $this->createTodo('Title', 'Description');

        $this->api('PATCH', '/api/todos/ZEN00001', ['description' => '']);

        self::assertNull($this->json()['description']);
    }

    public function testCompleteAndReopen(): void
    {
        $this->register();
        $this->createTodo();

        $this->api('PATCH', '/api/todos/ZEN00001', ['completed' => true]);
        self::assertTrue($this->json()['completed']);
        self::assertNotNull($this->json()['completedAt']);

        $this->api('PATCH', '/api/todos/ZEN00001', ['completed' => false]);
        self::assertFalse($this->json()['completed']);
        self::assertNull($this->json()['completedAt']);
    }

    public function testDeleteRemovesTodo(): void
    {
        $this->register();
        $this->createTodo();

        $this->api('DELETE', '/api/todos/ZEN00001');
        self::assertResponseStatusCodeSame(204);

        self::assertProblem(404, 'not_found', $this->api('GET', '/api/todos/ZEN00001'));
    }

    public function testCreateRejectsBlankTitle(): void
    {
        $this->register();

        $response = $this->api('POST', '/api/todos', ['title' => '   ']);

        self::assertProblem(422, 'validation_failed', $response);
        self::assertSame(['title' => 'Enter a task name.'], $this->violations());
    }

    public function testCreateRejectsTooLongValues(): void
    {
        $this->register();

        $response = $this->api('POST', '/api/todos', [
            'title' => str_repeat('a', 256),
            'description' => str_repeat('a', 5001),
        ]);

        self::assertProblem(422, 'validation_failed', $response);
        self::assertSame(['title', 'description'], array_keys($this->violations()));
    }

    public function testTitleLengthIsCountedAfterTrimming(): void
    {
        $this->register();

        $this->api('POST', '/api/todos', ['title' => '  '.str_repeat('a', 255).'  ']);

        self::assertResponseStatusCodeSame(201);
        self::assertSame(255, mb_strlen($this->json()['title']));
    }

    public function testNulByteIsRejected(): void
    {
        $this->register();

        $response = $this->api('POST', '/api/todos', ['title' => "a\0b", 'description' => "c\0d"]);

        self::assertProblem(422, 'validation_failed', $response);
        self::assertSame(['title', 'description'], array_keys($this->violations()));
    }

    public function testNullInPatchKeepsValue(): void
    {
        $this->register();
        $this->createTodo('Keep me', 'Keep me too');

        $this->api('PATCH', '/api/todos/ZEN00001', ['title' => null, 'description' => null, 'completed' => null]);

        self::assertResponseIsSuccessful();
        self::assertSame('Keep me', $this->json()['title']);
        self::assertSame('Keep me too', $this->json()['description']);
    }

    public function testPatchRejectsBlankTitle(): void
    {
        $this->register();
        $this->createTodo('Keep me');

        self::assertProblem(422, 'validation_failed', $this->api('PATCH', '/api/todos/ZEN00001', ['title' => '']));

        $this->api('GET', '/api/todos/ZEN00001');
        self::assertSame('Keep me', $this->json()['title']);
    }

    public function testWrongFieldTypeIsValidationError(): void
    {
        $this->register();
        $this->createTodo();

        $response = $this->api('PATCH', '/api/todos/ZEN00001', ['completed' => 'yes']);

        self::assertProblem(422, 'validation_failed', $response);
        self::assertArrayHasKey('completed', $this->violations());
    }

    public function testMalformedJsonIsBadRequest(): void
    {
        $this->register();

        self::assertProblem(400, 'bad_request', $this->api('POST', '/api/todos', '{"title": '));
    }

    public function testNonJsonBodyIsUnsupportedMediaType(): void
    {
        $this->register();

        $this->client->request('POST', '/api/todos', ['title' => 'Form post'], server: [
            'HTTP_X_CSRF_TOKEN' => $this->fetchCsrfToken(),
        ]);

        self::assertProblem(415, 'unsupported_media_type', $this->client->getResponse());
    }

    public function testWrongMethodIsJsonNotHtml(): void
    {
        $this->register();

        self::assertProblem(405, 'method_not_allowed', $this->api('PUT', '/api/todos/ZEN00001', ['title' => 'x']));
    }

    public function testTodosRequireLogin(): void
    {
        self::assertProblem(401, 'unauthenticated', $this->api('GET', '/api/todos'));
        self::assertProblem(401, 'unauthenticated', $this->api('POST', '/api/todos', ['title' => 'Anonymous']));
        self::assertProblem(401, 'unauthenticated', $this->api('GET', '/api/todos/ZEN00001'));
    }

    public function testUnknownApiRouteIsJsonNotHtml(): void
    {
        $this->register();

        self::assertProblem(404, 'not_found', $this->api('GET', '/api/nothing-here'));
    }
}

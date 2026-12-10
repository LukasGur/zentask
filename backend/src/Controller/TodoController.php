<?php

declare(strict_types=1);

namespace App\Controller;

use App\Api\TodoResource;
use App\Dto\CreateTodoRequest;
use App\Dto\UpdateTodoRequest;
use App\Entity\Todo;
use App\Entity\User;
use App\Repository\TodoRepository;
use App\Todo\TodoCreator;
use Doctrine\ORM\EntityManagerInterface;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\HttpKernel\Attribute\MapRequestPayload;
use Symfony\Component\HttpKernel\Exception\NotFoundHttpException;
use Symfony\Component\Routing\Attribute\Route;
use Symfony\Component\Routing\Generator\UrlGeneratorInterface;
use Symfony\Component\Security\Http\Attribute\CurrentUser;

/**
 * Todos of the logged-in user. The firewall guarantees a user on every route
 * under /api/todos (see access_control in security.yaml).
 *
 * A todo is addressed by its key. Keys are per user, so every lookup is
 * "this key of this user". Another user's key gives 404, not 403: the API does
 * not reveal that the todo exists.
 */
#[Route('/api/todos', name: 'api_todos_')]
final readonly class TodoController
{
    private const array KEY_REQUIREMENT = ['key' => '[A-Za-z0-9]{1,32}'];

    public function __construct(
        private TodoRepository $todos,
        private EntityManagerInterface $entityManager,
    ) {
    }

    #[Route('', name: 'list', methods: ['GET'])]
    public function list(#[CurrentUser] User $user): JsonResponse
    {
        return new JsonResponse([
            'items' => array_map(TodoResource::from(...), $this->todos->findAllOf($user)),
        ]);
    }

    #[Route('', name: 'create', methods: ['POST'])]
    public function create(
        #[CurrentUser] User $user,
        #[MapRequestPayload(acceptFormat: 'json')] CreateTodoRequest $payload,
        TodoCreator $todoCreator,
        UrlGeneratorInterface $urlGenerator,
    ): JsonResponse {
        $todo = $todoCreator->create($user, $payload->title, $payload->description);

        return new JsonResponse(TodoResource::from($todo), Response::HTTP_CREATED, [
            'Location' => $urlGenerator->generate('api_todos_get', ['key' => $todo->getKey()]),
        ]);
    }

    #[Route('/{key}', name: 'get', requirements: self::KEY_REQUIREMENT, methods: ['GET'])]
    public function get(#[CurrentUser] User $user, string $key): JsonResponse
    {
        return new JsonResponse(TodoResource::from($this->findOr404($user, $key)));
    }

    #[Route('/{key}', name: 'update', requirements: self::KEY_REQUIREMENT, methods: ['PATCH'])]
    public function update(
        #[CurrentUser] User $user,
        string $key,
        #[MapRequestPayload(acceptFormat: 'json')] UpdateTodoRequest $payload,
    ): JsonResponse {
        $todo = $this->findOr404($user, $key);

        if (null !== $payload->title) {
            $todo->rename($payload->title);
        }
        if (null !== $payload->description) {
            $todo->describe($payload->description);
        }
        if (null !== $payload->completed) {
            $todo->setCompleted($payload->completed);
        }

        $this->entityManager->flush();

        return new JsonResponse(TodoResource::from($todo));
    }

    #[Route('/{key}', name: 'delete', requirements: self::KEY_REQUIREMENT, methods: ['DELETE'])]
    public function delete(#[CurrentUser] User $user, string $key): Response
    {
        $this->entityManager->remove($this->findOr404($user, $key));
        $this->entityManager->flush();

        return new Response(null, Response::HTTP_NO_CONTENT);
    }

    private function findOr404(User $user, string $key): Todo
    {
        return $this->todos->findOneOf($user, $key)
            ?? throw new NotFoundHttpException(\sprintf('Todo "%s" was not found.', $key));
    }
}

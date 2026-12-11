<?php

declare(strict_types=1);

namespace App\Controller;

use App\Api\Problem;
use App\Api\UserResource;
use App\Dto\RegisterRequest;
use App\Entity\User;
use App\Repository\UserRepository;
use App\Security\CsrfProtectionListener;
use Doctrine\DBAL\Exception\UniqueConstraintViolationException;
use Doctrine\ORM\EntityManagerInterface;
use Symfony\Bundle\SecurityBundle\Security;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\HttpKernel\Attribute\MapRequestPayload;
use Symfony\Component\HttpKernel\Exception\UnsupportedMediaTypeHttpException;
use Symfony\Component\PasswordHasher\Hasher\UserPasswordHasherInterface;
use Symfony\Component\RateLimiter\RateLimiterFactoryInterface;
use Symfony\Component\Routing\Attribute\Route;
use Symfony\Component\Security\Csrf\CsrfTokenManagerInterface;
use Symfony\Component\Security\Http\Attribute\CurrentUser;

#[Route('/api/auth', name: 'api_auth_')]
final class AuthController
{
    private const string USERNAME_TAKEN = 'This username is already taken.';

    #[Route('/csrf-token', name: 'csrf_token', methods: ['GET'])]
    public function csrfToken(CsrfTokenManagerInterface $csrfTokenManager): JsonResponse
    {
        $response = new JsonResponse([
            'csrfToken' => $csrfTokenManager->getToken(CsrfProtectionListener::TOKEN_ID)->getValue(),
        ]);
        $response->headers->set('Cache-Control', 'no-store');

        return $response;
    }

    #[Route('/register', name: 'register', methods: ['POST'])]
    public function register(
        #[MapRequestPayload(acceptFormat: 'json')] RegisterRequest $payload,
        UserRepository $users,
        UserPasswordHasherInterface $passwordHasher,
        EntityManagerInterface $entityManager,
        Security $security,
        Request $request,
        RateLimiterFactoryInterface $registrationLimiter,
    ): JsonResponse {
        $limit = $registrationLimiter->create($request->getClientIp())->consume();
        if (!$limit->isAccepted()) {
            $response = Problem::response(
                Response::HTTP_TOO_MANY_REQUESTS,
                Problem::TOO_MANY_ATTEMPTS,
                'Too many registrations from this address. Try again later.',
            );
            $response->headers->set('Retry-After', (string) max(1, $limit->getRetryAfter()->getTimestamp() - time()));

            return $response;
        }

        if (null !== $users->loadUserByIdentifier($payload->username)) {
            return Problem::validationFailed('username', self::USERNAME_TAKEN);
        }

        $user = new User($payload->username);
        $user->setPassword($passwordHasher->hashPassword($user, $payload->password));
        $entityManager->persist($user);

        try {
            $entityManager->flush();
        } catch (UniqueConstraintViolationException) {
            // Two registrations with the same username at the same moment: the unique index decides.
            return Problem::validationFailed('username', self::USERNAME_TAKEN);
        }

        // A new account is logged in at once, so the user does not type the password twice.
        $security->login($user, 'json_login', 'main');

        return new JsonResponse(UserResource::from($user), Response::HTTP_CREATED);
    }

    /**
     * The "json_login" authenticator of the firewall answers this route before
     * the controller runs (see config/packages/security.yaml). The request only
     * gets here when its body is not JSON, which the authenticator ignores.
     */
    #[Route('/login', name: 'login', methods: ['POST'])]
    public function login(): never
    {
        throw new UnsupportedMediaTypeHttpException('Send the credentials as JSON with the Content-Type "application/json".');
    }

    /** Handled by the firewall too ("logout" in security.yaml). The route only fixes the path and the method. */
    #[Route('/logout', name: 'logout', methods: ['POST'])]
    public function logout(): never
    {
        throw new \LogicException('The security firewall must handle this route.');
    }

    #[Route('/me', name: 'me', methods: ['GET'])]
    public function me(#[CurrentUser] User $user): JsonResponse
    {
        return new JsonResponse(UserResource::from($user));
    }
}

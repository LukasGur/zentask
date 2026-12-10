<?php

declare(strict_types=1);

namespace App\Security;

use App\Api\Problem;
use Symfony\Component\EventDispatcher\Attribute\AsEventListener;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\HttpKernel\Event\RequestEvent;
use Symfony\Component\Security\Csrf\CsrfToken;
use Symfony\Component\Security\Csrf\CsrfTokenManagerInterface;

/**
 * Rejects every state-changing API request that does not carry the CSRF token
 * of the current session in the X-CSRF-Token header.
 *
 * The session cookie is sent by the browser automatically, also on a request
 * forged by another site. The token is not: the attacker's page cannot read
 * it (same-origin policy) and cannot set a custom header on a cross-site
 * request. The client gets the token from GET /api/auth/csrf-token.
 *
 * Login, register and logout are covered too, so nobody can log a victim into
 * an account the attacker controls.
 */
final readonly class CsrfProtectionListener
{
    public const string TOKEN_ID = 'api';
    public const string HEADER = 'X-CSRF-Token';

    public function __construct(private CsrfTokenManagerInterface $csrfTokenManager)
    {
    }

    // Priority 9: after the session and the router are ready, before the security firewall (8) authenticates.
    #[AsEventListener(priority: 9)]
    public function onKernelRequest(RequestEvent $event): void
    {
        $request = $event->getRequest();

        if (!$event->isMainRequest() || $request->isMethodSafe() || !str_starts_with($request->getPathInfo(), '/api')) {
            return;
        }

        $token = $request->headers->get(self::HEADER, '');

        if ('' === $token || !$this->csrfTokenManager->isTokenValid(new CsrfToken(self::TOKEN_ID, $token))) {
            $event->setResponse(Problem::response(
                Response::HTTP_FORBIDDEN,
                Problem::CSRF_TOKEN_INVALID,
                \sprintf('Missing or invalid CSRF token. Get one from GET /api/auth/csrf-token and send it in the %s header.', self::HEADER),
            ));
        }
    }
}

<?php

declare(strict_types=1);

namespace App\Security;

use App\Api\Problem;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\Security\Core\Exception\AuthenticationException;
use Symfony\Component\Security\Core\Exception\TooManyLoginAttemptsAuthenticationException;
use Symfony\Component\Security\Http\Authentication\AuthenticationFailureHandlerInterface;

final class LoginFailureHandler implements AuthenticationFailureHandlerInterface
{
    public function onAuthenticationFailure(Request $request, AuthenticationException $exception): Response
    {
        if ($exception instanceof TooManyLoginAttemptsAuthenticationException) {
            return Problem::response(
                Response::HTTP_TOO_MANY_REQUESTS,
                Problem::TOO_MANY_ATTEMPTS,
                'Too many failed login attempts. Try again in a minute.',
            );
        }

        // One message for "unknown user" and "wrong password", so the API does not reveal which usernames exist.
        return Problem::response(Response::HTTP_UNAUTHORIZED, Problem::INVALID_CREDENTIALS, 'Wrong username or password.');
    }
}

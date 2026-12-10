<?php

declare(strict_types=1);

namespace App\Security;

use App\Api\Problem;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\Security\Core\Exception\AuthenticationException;
use Symfony\Component\Security\Http\EntryPoint\AuthenticationEntryPointInterface;

/** Answers 401 as JSON when an anonymous client calls a protected endpoint. */
final class ApiAuthenticationEntryPoint implements AuthenticationEntryPointInterface
{
    public function start(Request $request, ?AuthenticationException $authException = null): Response
    {
        return Problem::response(Response::HTTP_UNAUTHORIZED, Problem::UNAUTHENTICATED, 'You are not logged in.');
    }
}

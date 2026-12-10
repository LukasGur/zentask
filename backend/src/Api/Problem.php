<?php

declare(strict_types=1);

namespace App\Api;

use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Response;

/**
 * Builds the one error format of the API: RFC 9457 "problem details" with two
 * extra members. "code" is a stable machine-readable name the frontend can
 * switch on, and "violations" lists invalid fields.
 */
final class Problem
{
    public const string VALIDATION_FAILED = 'validation_failed';
    public const string BAD_REQUEST = 'bad_request';
    public const string UNAUTHENTICATED = 'unauthenticated';
    public const string INVALID_CREDENTIALS = 'invalid_credentials';
    public const string TOO_MANY_ATTEMPTS = 'too_many_attempts';
    public const string CSRF_TOKEN_INVALID = 'csrf_token_invalid';
    public const string FORBIDDEN = 'forbidden';
    public const string NOT_FOUND = 'not_found';
    public const string METHOD_NOT_ALLOWED = 'method_not_allowed';
    public const string UNSUPPORTED_MEDIA_TYPE = 'unsupported_media_type';
    public const string INTERNAL_ERROR = 'internal_error';

    /**
     * @param list<array{field: string, message: string}> $violations
     */
    public static function response(int $status, string $code, string $detail, array $violations = []): JsonResponse
    {
        $body = [
            'type' => 'about:blank',
            'title' => Response::$statusTexts[$status] ?? 'Error',
            'status' => $status,
            'code' => $code,
            'detail' => $detail,
        ];

        if ([] !== $violations) {
            $body['violations'] = $violations;
        }

        return new JsonResponse($body, $status, ['Content-Type' => 'application/problem+json']);
    }

    public static function validationFailed(string $field, string $message): JsonResponse
    {
        return self::response(
            Response::HTTP_UNPROCESSABLE_ENTITY,
            self::VALIDATION_FAILED,
            'The request body is not valid.',
            [['field' => $field, 'message' => $message]],
        );
    }
}

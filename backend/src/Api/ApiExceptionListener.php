<?php

declare(strict_types=1);

namespace App\Api;

use Symfony\Component\EventDispatcher\Attribute\AsEventListener;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\HttpKernel\Event\ExceptionEvent;
use Symfony\Component\HttpKernel\Exception\HttpExceptionInterface;
use Symfony\Component\Validator\Exception\ValidationFailedException;

/**
 * Turns every exception under /api into a problem+json response, so the
 * frontend never has to parse an HTML error page.
 *
 * Authentication and access-denied exceptions do not reach this listener: the
 * security firewall handles them first (see config/packages/security.yaml).
 */
final readonly class ApiExceptionListener
{
    private const array CODES = [
        Response::HTTP_BAD_REQUEST => Problem::BAD_REQUEST,
        Response::HTTP_UNAUTHORIZED => Problem::UNAUTHENTICATED,
        Response::HTTP_FORBIDDEN => Problem::FORBIDDEN,
        Response::HTTP_NOT_FOUND => Problem::NOT_FOUND,
        Response::HTTP_METHOD_NOT_ALLOWED => Problem::METHOD_NOT_ALLOWED,
        Response::HTTP_UNSUPPORTED_MEDIA_TYPE => Problem::UNSUPPORTED_MEDIA_TYPE,
        Response::HTTP_UNPROCESSABLE_ENTITY => Problem::VALIDATION_FAILED,
    ];

    // Priority -1: after the kernel logged the exception (priority 0). Setting a response stops
    // the event, so a listener that ran earlier would silence the log.
    #[AsEventListener(priority: -1)]
    public function onKernelException(ExceptionEvent $event): void
    {
        if (!str_starts_with($event->getRequest()->getPathInfo(), '/api')) {
            return;
        }

        $exception = $event->getThrowable();

        if (!$exception instanceof HttpExceptionInterface) {
            // The exception is in the log. The client gets no internals.
            $event->setResponse(Problem::response(
                Response::HTTP_INTERNAL_SERVER_ERROR,
                Problem::INTERNAL_ERROR,
                'An unexpected error occurred.',
            ));

            return;
        }

        $status = $exception->getStatusCode();
        $previous = $exception->getPrevious();

        // #[MapRequestPayload] wraps failed validation in a 422 HTTP exception.
        if ($previous instanceof ValidationFailedException) {
            $violations = [];
            foreach ($previous->getViolations() as $violation) {
                $violations[] = [
                    'field' => $violation->getPropertyPath(),
                    'message' => (string) $violation->getMessage(),
                ];
            }

            $response = Problem::response($status, Problem::VALIDATION_FAILED, 'The request body is not valid.', $violations);
        } else {
            $response = Problem::response(
                $status,
                self::CODES[$status] ?? ($status >= 500 ? Problem::INTERNAL_ERROR : Problem::BAD_REQUEST),
                $status >= 500 ? 'An unexpected error occurred.' : $exception->getMessage(),
            );
        }

        $response->headers->add($exception->getHeaders());
        $event->setResponse($response);
    }
}

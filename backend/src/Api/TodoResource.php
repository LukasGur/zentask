<?php

declare(strict_types=1);

namespace App\Api;

use App\Entity\Todo;

/** JSON shape of a todo. Matches the "Todo" schema in openapi/openapi.yaml. */
final class TodoResource
{
    /**
     * @return array{key: string, title: string, description: ?string, completed: bool, completedAt: ?string, createdAt: string, updatedAt: string}
     */
    public static function from(Todo $todo): array
    {
        return [
            'key' => $todo->getKey(),
            'title' => $todo->getTitle(),
            'description' => $todo->getDescription(),
            'completed' => $todo->isCompleted(),
            'completedAt' => $todo->getCompletedAt()?->format(\DATE_RFC3339),
            'createdAt' => $todo->getCreatedAt()->format(\DATE_RFC3339),
            'updatedAt' => $todo->getUpdatedAt()->format(\DATE_RFC3339),
        ];
    }
}

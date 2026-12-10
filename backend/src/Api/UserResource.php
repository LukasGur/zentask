<?php

declare(strict_types=1);

namespace App\Api;

use App\Entity\User;

/** JSON shape of a user. Matches the "User" schema in openapi/openapi.yaml. */
final class UserResource
{
    /**
     * @return array{username: string}
     */
    public static function from(User $user): array
    {
        return ['username' => $user->getUsername()];
    }
}

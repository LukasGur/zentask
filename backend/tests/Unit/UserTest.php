<?php

declare(strict_types=1);

namespace App\Tests\Unit;

use App\Entity\User;
use PHPUnit\Framework\TestCase;

final class UserTest extends TestCase
{
    /** Symfony serializes the user into the session. The hash must not leave the database. */
    public function testSessionDataDoesNotContainPasswordHash(): void
    {
        $user = new User('Anette');
        $user->setPassword(password_hash('correct-horse-battery', \PASSWORD_BCRYPT, ['cost' => 4]));

        self::assertStringNotContainsString((string) $user->getPassword(), serialize($user));
    }
}

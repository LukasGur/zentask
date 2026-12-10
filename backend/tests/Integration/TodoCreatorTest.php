<?php

declare(strict_types=1);

namespace App\Tests\Integration;

use App\Entity\User;
use App\Todo\TodoCreator;
use Doctrine\DBAL\Connection;
use Doctrine\DBAL\Exception as DatabaseException;
use Doctrine\ORM\EntityManagerInterface;
use Symfony\Bundle\FrameworkBundle\Test\KernelTestCase;

/**
 * TodoCreator against a real database, without HTTP.
 *
 * Real parallel requests are covered by e2e/api.spec.ts (25 creates at once).
 * That test fails when the row lock is removed from TodoCreator.
 */
final class TodoCreatorTest extends KernelTestCase
{
    private EntityManagerInterface $entityManager;
    private TodoCreator $todoCreator;

    protected function setUp(): void
    {
        self::bootKernel();
        static::getContainer()->get(Connection::class)->executeStatement('TRUNCATE users, todos CASCADE');
        $this->entityManager = static::getContainer()->get(EntityManagerInterface::class);
        $this->todoCreator = static::getContainer()->get(TodoCreator::class);
    }

    /**
     * Another request of the same user can commit between "this request loaded
     * the user" and "this request creates a todo". The counter in memory is
     * then stale, and using it would produce a key that already exists.
     */
    public function testCounterIsReadAgainFromDatabaseBeforeItIsUsed(): void
    {
        $user = $this->createUser();
        self::assertSame('ZEN00001', $this->todoCreator->create($user, 'First', null)->getKey());

        // "Another request" moves the counter. The $user object in memory still says 1.
        $this->entityManager->getConnection()->executeStatement('UPDATE users SET last_todo_number = 41');

        self::assertSame('ZEN00042', $this->todoCreator->create($user, 'Second', null)->getKey());
    }

    public function testCounterAndTodoAreSavedTogether(): void
    {
        $user = $this->createUser();

        $this->todoCreator->create($user, 'First', null);
        $this->todoCreator->create($user, 'Second', null);

        $connection = $this->entityManager->getConnection();
        self::assertSame(2, (int) $connection->fetchOne('SELECT last_todo_number FROM users'));
        self::assertSame(
            [['number' => 1, 'todo_key' => 'ZEN00001'], ['number' => 2, 'todo_key' => 'ZEN00002']],
            $connection->fetchAllAssociative('SELECT number, todo_key FROM todos ORDER BY number'),
        );
    }

    public function testFailedCreateDoesNotConsumeNumber(): void
    {
        $user = $this->createUser();
        $this->todoCreator->create($user, 'First', null);

        $insertFailed = false;
        try {
            // 300 characters do not fit the title column: the insert fails and the transaction rolls back.
            $this->todoCreator->create($user, str_repeat('a', 300), null);
        } catch (DatabaseException) {
            $insertFailed = true;
        }

        self::assertTrue($insertFailed);
        self::assertSame(1, (int) static::getContainer()->get(Connection::class)->fetchOne('SELECT last_todo_number FROM users'));
    }

    private function createUser(): User
    {
        $user = new User('Anette');
        $user->setPassword(password_hash('correct-horse-battery', \PASSWORD_BCRYPT, ['cost' => 4]));
        $this->entityManager->persist($user);
        $this->entityManager->flush();

        return $user;
    }
}

<?php

declare(strict_types=1);

namespace App\Todo;

use App\Entity\Todo;
use App\Entity\User;
use Doctrine\DBAL\LockMode;
use Doctrine\ORM\EntityManagerInterface;

/**
 * Creates a todo and gives it the next key of its owner.
 *
 * Keys must be sequential per user, unique and never reused, and the database
 * must not generate them (no auto-increment, sequence or trigger). So the
 * counter lives on the user row and this class does the increment:
 *
 *  1. open a transaction;
 *  2. lock the user row (SELECT ... FOR UPDATE) and re-read the counter;
 *  3. increment the counter in PHP and format the key;
 *  4. insert the todo and update the counter in the same commit.
 *
 * A second request of the same user waits at step 2 until the first one
 * commits, then reads the new counter. Other users are not blocked, because
 * the lock is on one user row. If the transaction fails, the counter and the
 * todo roll back together, so there is no gap. Deleting a todo does not touch
 * the counter, so its key is never given again.
 *
 * The unique indexes on (owner, number) and (owner, key) are a safety net: a
 * bug here becomes a failed insert, never a duplicate key.
 */
final readonly class TodoCreator
{
    public function __construct(
        private EntityManagerInterface $entityManager,
        private TodoKeyFormatter $keyFormatter,
    ) {
    }

    public function create(User $owner, string $title, ?string $description): Todo
    {
        return $this->entityManager->wrapInTransaction(function () use ($owner, $title, $description): Todo {
            $this->entityManager->refresh($owner, LockMode::PESSIMISTIC_WRITE);

            $number = $owner->allocateTodoNumber();
            $todo = new Todo($owner, $number, $this->keyFormatter->format($number), $title, $description);
            $this->entityManager->persist($todo);

            return $todo;
        });
    }
}

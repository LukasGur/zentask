<?php

declare(strict_types=1);

namespace App\Repository;

use App\Entity\Todo;
use App\Entity\User;
use Doctrine\Bundle\DoctrineBundle\Repository\ServiceEntityRepository;
use Doctrine\Persistence\ManagerRegistry;

/**
 * Every query takes the owner. There is no method that reads a todo without
 * one, so a controller cannot return another user's todo by mistake.
 *
 * @extends ServiceEntityRepository<Todo>
 */
class TodoRepository extends ServiceEntityRepository
{
    public function __construct(ManagerRegistry $registry)
    {
        parent::__construct($registry, Todo::class);
    }

    /**
     * @return list<Todo>
     */
    public function findAllOf(User $owner): array
    {
        return $this->findBy(['owner' => $owner], ['number' => 'ASC']);
    }

    public function findOneOf(User $owner, string $key): ?Todo
    {
        return $this->findOneBy(['owner' => $owner, 'key' => $key]);
    }
}

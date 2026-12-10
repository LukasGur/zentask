<?php

declare(strict_types=1);

namespace App\Entity;

use App\Repository\UserRepository;
use Doctrine\DBAL\Types\Types;
use Doctrine\ORM\Mapping as ORM;
use Symfony\Bridge\Doctrine\Types\UuidType;
use Symfony\Component\Security\Core\User\PasswordAuthenticatedUserInterface;
use Symfony\Component\Security\Core\User\UserInterface;
use Symfony\Component\Uid\Uuid;

#[ORM\Entity(repositoryClass: UserRepository::class)]
#[ORM\Table(name: 'users')]
class User implements UserInterface, PasswordAuthenticatedUserInterface
{
    #[ORM\Id]
    #[ORM\Column(type: UuidType::NAME)]
    private Uuid $id;

    /** The username as the user typed it. Shown in the UI. */
    #[ORM\Column(length: 32)]
    private string $username;

    /** Lower-cased username. Login and uniqueness use this column, so "Anette" and "anette" are one account. */
    #[ORM\Column(length: 32, unique: true)]
    private string $usernameCanonical;

    #[ORM\Column]
    private string $password = '';

    /**
     * Number of the last todo key given to this user. It only grows, so a
     * deleted todo never frees its key. See App\Todo\TodoCreator.
     */
    #[ORM\Column(type: Types::INTEGER)]
    private int $lastTodoNumber = 0;

    #[ORM\Column(type: Types::DATETIMETZ_IMMUTABLE)]
    private \DateTimeImmutable $createdAt;

    public function __construct(string $username)
    {
        $this->id = Uuid::v7();
        $this->username = $username;
        $this->usernameCanonical = self::canonicalize($username);
        $this->createdAt = new \DateTimeImmutable();
    }

    public static function canonicalize(string $username): string
    {
        return mb_strtolower(trim($username));
    }

    public function getId(): Uuid
    {
        return $this->id;
    }

    public function getUsername(): string
    {
        return $this->username;
    }

    public function getUserIdentifier(): string
    {
        \assert('' !== $this->usernameCanonical);

        return $this->usernameCanonical;
    }

    public function getRoles(): array
    {
        return ['ROLE_USER'];
    }

    public function getPassword(): string
    {
        return $this->password;
    }

    public function setPassword(string $hashedPassword): void
    {
        $this->password = $hashedPassword;
    }

    /**
     * What goes into the session file. The password hash is replaced by a short
     * checksum of it: the hash itself never leaves the database, and a changed
     * password still logs out the other sessions of the user.
     *
     * @return array<string, mixed>
     */
    public function __serialize(): array
    {
        /** @var array<string, mixed> $data */
        $data = (array) $this;
        $data["\0".self::class."\0password"] = hash('crc32c', $this->password);

        return $data;
    }

    /**
     * Returns the next todo number of this user and remembers it.
     *
     * The caller must hold a row lock on this user, otherwise two concurrent
     * requests read the same value and produce the same key.
     */
    public function allocateTodoNumber(): int
    {
        return ++$this->lastTodoNumber;
    }
}

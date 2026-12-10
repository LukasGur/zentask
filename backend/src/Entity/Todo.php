<?php

declare(strict_types=1);

namespace App\Entity;

use App\Repository\TodoRepository;
use Doctrine\DBAL\Types\Types;
use Doctrine\ORM\Mapping as ORM;
use Symfony\Bridge\Doctrine\Types\UuidType;
use Symfony\Component\Uid\Uuid;

#[ORM\Entity(repositoryClass: TodoRepository::class)]
#[ORM\Table(name: 'todos')]
#[ORM\UniqueConstraint(name: 'uniq_todos_owner_number', columns: ['owner_id', 'number'])]
#[ORM\UniqueConstraint(name: 'uniq_todos_owner_key', columns: ['owner_id', 'todo_key'])]
class Todo
{
    #[ORM\Id]
    #[ORM\Column(type: UuidType::NAME)]
    private Uuid $id;

    #[ORM\ManyToOne(targetEntity: User::class)]
    #[ORM\JoinColumn(nullable: false, onDelete: 'CASCADE')]
    private User $owner;

    /** Position in the owner's sequence: 1, 2, 3... The list is ordered by it. */
    #[ORM\Column(type: Types::INTEGER)]
    private int $number;

    /**
     * The formatted key, for example "ZEN00001". It is stored, not computed on
     * read, so a later change of the prefix or digit count does not rename
     * existing todos.
     */
    #[ORM\Column(name: 'todo_key', length: 32)]
    private string $key;

    #[ORM\Column(length: 255)]
    private string $title;

    #[ORM\Column(type: Types::TEXT, nullable: true)]
    private ?string $description;

    #[ORM\Column(type: Types::DATETIMETZ_IMMUTABLE, nullable: true)]
    private ?\DateTimeImmutable $completedAt = null;

    #[ORM\Column(type: Types::DATETIMETZ_IMMUTABLE)]
    private \DateTimeImmutable $createdAt;

    #[ORM\Column(type: Types::DATETIMETZ_IMMUTABLE)]
    private \DateTimeImmutable $updatedAt;

    public function __construct(User $owner, int $number, string $key, string $title, ?string $description)
    {
        $this->id = Uuid::v7();
        $this->owner = $owner;
        $this->number = $number;
        $this->key = $key;
        $this->title = trim($title);
        $this->description = self::normalizeDescription($description);
        $this->createdAt = $this->updatedAt = new \DateTimeImmutable();
    }

    public function getId(): Uuid
    {
        return $this->id;
    }

    public function getOwner(): User
    {
        return $this->owner;
    }

    public function getNumber(): int
    {
        return $this->number;
    }

    public function getKey(): string
    {
        return $this->key;
    }

    public function getTitle(): string
    {
        return $this->title;
    }

    public function getDescription(): ?string
    {
        return $this->description;
    }

    public function isCompleted(): bool
    {
        return null !== $this->completedAt;
    }

    public function getCompletedAt(): ?\DateTimeImmutable
    {
        return $this->completedAt;
    }

    public function getCreatedAt(): \DateTimeImmutable
    {
        return $this->createdAt;
    }

    public function getUpdatedAt(): \DateTimeImmutable
    {
        return $this->updatedAt;
    }

    public function rename(string $title): void
    {
        $this->title = trim($title);
        $this->touch();
    }

    public function describe(?string $description): void
    {
        $this->description = self::normalizeDescription($description);
        $this->touch();
    }

    public function setCompleted(bool $completed): void
    {
        if ($completed === $this->isCompleted()) {
            return;
        }

        $this->completedAt = $completed ? new \DateTimeImmutable() : null;
        $this->touch();
    }

    private function touch(): void
    {
        $this->updatedAt = new \DateTimeImmutable();
    }

    /** An empty or whitespace-only description means "no description". */
    private static function normalizeDescription(?string $description): ?string
    {
        $description = trim($description ?? '');

        return '' === $description ? null : $description;
    }
}

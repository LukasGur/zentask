<?php

declare(strict_types=1);

namespace App\Dto;

use Symfony\Component\Validator\Constraints as Assert;

/**
 * Body of PATCH /api/todos/{key}. Every field is optional: a field that is
 * missing (or null) keeps its current value. Send an empty description to
 * remove the description.
 */
final readonly class UpdateTodoRequest
{
    public function __construct(
        #[Assert\Sequentially([
            new Assert\NotBlank(message: 'Enter a task name.', allowNull: true, normalizer: 'trim'),
            new Assert\Length(max: CreateTodoRequest::TITLE_MAX_LENGTH, normalizer: 'trim', maxMessage: 'Use at most {{ limit }} characters.'),
            new Assert\Regex(CreateTodoRequest::NUL_BYTE, message: 'Remove the invalid character.', match: false),
        ])]
        public ?string $title = null,

        #[Assert\Length(max: CreateTodoRequest::DESCRIPTION_MAX_LENGTH, maxMessage: 'Use at most {{ limit }} characters.')]
        #[Assert\Regex(CreateTodoRequest::NUL_BYTE, message: 'Remove the invalid character.', match: false)]
        public ?string $description = null,

        public ?bool $completed = null,
    ) {
    }
}

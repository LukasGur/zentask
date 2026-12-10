<?php

declare(strict_types=1);

namespace App\Dto;

use Symfony\Component\Validator\Constraints as Assert;

final readonly class CreateTodoRequest
{
    public const int TITLE_MAX_LENGTH = 255;
    public const int DESCRIPTION_MAX_LENGTH = 5000;
    /** PostgreSQL text cannot hold a NUL byte: it would cut the value or fail the insert. */
    public const string NUL_BYTE = '/\x00/';

    public function __construct(
        #[Assert\Sequentially([
            new Assert\NotBlank(message: 'Enter a task name.', normalizer: 'trim'),
            new Assert\Length(max: self::TITLE_MAX_LENGTH, normalizer: 'trim', maxMessage: 'Use at most {{ limit }} characters.'),
            new Assert\Regex(self::NUL_BYTE, message: 'Remove the invalid character.', match: false),
        ])]
        public string $title = '',

        #[Assert\Length(max: self::DESCRIPTION_MAX_LENGTH, maxMessage: 'Use at most {{ limit }} characters.')]
        #[Assert\Regex(self::NUL_BYTE, message: 'Remove the invalid character.', match: false)]
        public ?string $description = null,
    ) {
    }
}

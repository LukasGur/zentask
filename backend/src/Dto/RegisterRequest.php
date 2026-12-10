<?php

declare(strict_types=1);

namespace App\Dto;

use Symfony\Component\Validator\Constraints as Assert;

final readonly class RegisterRequest
{
    public function __construct(
        #[Assert\Sequentially([
            new Assert\NotBlank(message: 'Enter a username.', normalizer: 'trim'),
            new Assert\Length(min: 3, max: 32, minMessage: 'Use at least {{ limit }} characters.', maxMessage: 'Use at most {{ limit }} characters.'),
            new Assert\Regex('/^[A-Za-z0-9._-]+$/', message: 'Use only letters, digits, dots, hyphens and underscores.'),
        ])]
        public string $username = '',

        #[Assert\Sequentially([
            new Assert\NotBlank(message: 'Enter a password.'),
            new Assert\Length(min: 8, max: 128, minMessage: 'Use at least {{ limit }} characters.', maxMessage: 'Use at most {{ limit }} characters.'),
        ])]
        public string $password = '',
    ) {
    }
}

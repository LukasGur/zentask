<?php

declare(strict_types=1);

namespace App\Todo;

use Symfony\Component\DependencyInjection\Attribute\Autowire;

/**
 * Turns a sequence number into a Jira-like key: 1 becomes "ZEN00001".
 *
 * Prefix and digit count come from configuration (TODO_KEY_PREFIX and
 * TODO_KEY_DIGITS, see config/services.yaml).
 */
final readonly class TodoKeyFormatter
{
    public function __construct(
        #[Autowire(param: 'app.todo_key.prefix')]
        private string $prefix,
        #[Autowire(param: 'app.todo_key.digits')]
        private int $digits,
    ) {
        // Letters only. With a digit in the prefix, a later prefix change could produce a key that
        // already exists ("A1" + "1" and "A" + "11" are both "A11").
        if (1 !== preg_match('/^[A-Z]{1,10}$/', $prefix)) {
            throw new \InvalidArgumentException(\sprintf('Todo key prefix must be 1 to 10 upper-case letters, "%s" given.', $prefix));
        }

        if ($digits < 1 || $digits > 12) {
            throw new \InvalidArgumentException(\sprintf('Todo key digit count must be between 1 and 12, %d given.', $digits));
        }
    }

    /**
     * A number with more digits than configured is not cut: with 5 digits,
     * todo 100000 gets "ZEN100000". The key stays unique and the user is not
     * blocked from creating todos.
     */
    public function format(int $number): string
    {
        if ($number < 1) {
            throw new \InvalidArgumentException(\sprintf('Todo number must be positive, %d given.', $number));
        }

        return $this->prefix.str_pad((string) $number, $this->digits, '0', \STR_PAD_LEFT);
    }
}

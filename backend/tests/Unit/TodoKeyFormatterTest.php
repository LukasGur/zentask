<?php

declare(strict_types=1);

namespace App\Tests\Unit;

use App\Todo\TodoKeyFormatter;
use PHPUnit\Framework\Attributes\DataProvider;
use PHPUnit\Framework\TestCase;

final class TodoKeyFormatterTest extends TestCase
{
    #[DataProvider('provideKeys')]
    public function testFormatsNumberWithPrefixAndPadding(string $prefix, int $digits, int $number, string $expected): void
    {
        self::assertSame($expected, (new TodoKeyFormatter($prefix, $digits))->format($number));
    }

    /**
     * @return iterable<string, array{string, int, int, string}>
     */
    public static function provideKeys(): iterable
    {
        yield 'first key' => ['ZEN', 5, 1, 'ZEN00001'];
        yield 'two digits' => ['ZEN', 5, 42, 'ZEN00042'];
        yield 'largest padded number' => ['ZEN', 5, 99999, 'ZEN99999'];
        yield 'number longer than the digit count is not cut' => ['ZEN', 5, 100000, 'ZEN100000'];
        yield 'other prefix and digit count' => ['TASK', 3, 7, 'TASK007'];
        yield 'one digit' => ['A', 1, 9, 'A9'];
    }

    #[DataProvider('provideInvalidConfiguration')]
    public function testRejectsInvalidConfiguration(string $prefix, int $digits): void
    {
        $this->expectException(\InvalidArgumentException::class);

        new TodoKeyFormatter($prefix, $digits);
    }

    /**
     * @return iterable<string, array{string, int}>
     */
    public static function provideInvalidConfiguration(): iterable
    {
        yield 'empty prefix' => ['', 5];
        yield 'lower-case prefix' => ['zen', 5];
        yield 'prefix starting with a digit' => ['1ZEN', 5];
        yield 'prefix with a separator' => ['ZEN-', 5];
        yield 'zero digits' => ['ZEN', 0];
        yield 'too many digits' => ['ZEN', 13];
    }

    public function testRejectsNumberBelowOne(): void
    {
        $this->expectException(\InvalidArgumentException::class);

        (new TodoKeyFormatter('ZEN', 5))->format(0);
    }
}

<?php
namespace Tests\utils;

/**
 * Minimal stand-ins for Craft elements, so service logic can be unit tested
 * without touching the database.
 */
final class Fakes
{
    /** A Matrix-like block with a type handle and field values. */
    public static function block(string $handle, array $fieldValues = []): object
    {
        return new class($handle, $fieldValues) {
            public function __construct(private string $handle, public array $fieldValues) {}

            public function getType(): object
            {
                return (object) ['handle' => $this->handle];
            }
        };
    }

    /** A query-like object exposing all() and one(). */
    public static function query(array $items): object
    {
        return new class($items) {
            public function __construct(private array $items) {}

            public function all(): array
            {
                return $this->items;
            }

            public function one(): mixed
            {
                return $this->items[0] ?? null;
            }
        };
    }

    /** A lesson entry. Section 10 is the "lesson" section. */
    public static function lesson(array $blocks, int $sectionId = 10): object
    {
        return (object) [
            'sectionId' => $sectionId,
            'lessonBlocks' => self::query($blocks),
        ];
    }

    public static function chapter(): object
    {
        return self::block('chapter');
    }

    public static function taskDone(string $text): object
    {
        return self::block('taskDone', ['taskText' => $text]);
    }

    public static function sendInAnswer(string $question, string $answer): object
    {
        return self::block('sendInAnswer', ['question' => $question, 'answer' => $answer]);
    }
}

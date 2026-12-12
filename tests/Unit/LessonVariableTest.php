<?php
namespace Tests\Unit;

use PHPUnit\Framework\TestCase;
use mesusah\crafthaxor\variables\LessonVariable;
use Tests\utils\Fakes;

/** craft.haxorLesson.* in templates delegates to the lessons service. */
final class LessonVariableTest extends TestCase
{
    public function test_delegates_to_lessons_service(): void
    {
        $lesson = Fakes::lesson([
            Fakes::chapter(),
            Fakes::taskDone('Do it'),
            Fakes::sendInAnswer('Q', 'Abc 1'),
        ]);
        $variable = new LessonVariable();

        $this->assertSame(2, $variable->getEntryTaskN($lesson));
        $this->assertSame(2, $variable->getChapterTaskN($lesson, 1));
        $this->assertSame([1 => [1 => 'Do it', 2 => ['q' => 'Q', 'a' => 'Abc 1']]], $variable->getLessonTasks($lesson));
        $this->assertSame('Abc 1', $variable->getTaskAnswer($lesson, 1, 2));
        $this->assertSame('∗∗∗ ∗', $variable->getTaskAnswerObfuscated($lesson, 1, 2));
    }
}

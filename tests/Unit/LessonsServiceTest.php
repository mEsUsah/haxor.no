<?php
namespace Tests\Unit;

use PHPUnit\Framework\TestCase;
use mesusah\crafthaxor\services\LessonsService;
use Tests\utils\Fakes;

final class LessonsServiceTest extends TestCase
{
    private LessonsService $service;
    private object $lesson;

    protected function setUp(): void
    {
        $this->service = new LessonsService();

        // Chapter 1: one plain task and one answerable task.
        // Chapter 2: two answerable tasks.
        // Chapter 3: no tasks.
        $this->lesson = Fakes::lesson([
            Fakes::block('text'),
            Fakes::chapter(),
            Fakes::taskDone('Plug in the micro:bit'),
            Fakes::block('image'),
            Fakes::sendInAnswer('What is 2+2?', 'Four'),
            Fakes::chapter(),
            Fakes::sendInAnswer('Name the board', 'micro:bit V2'),
            Fakes::sendInAnswer('Pin for LED', 'P0'),
            Fakes::chapter(),
            Fakes::block('text'),
        ]);
    }

    public function test_counts_all_tasks_in_a_lesson(): void
    {
        $this->assertSame(4, $this->service->getEntryTaskN($this->lesson));
    }

    public function test_task_count_is_zero_for_lesson_without_tasks(): void
    {
        $lesson = Fakes::lesson([Fakes::chapter(), Fakes::block('text')]);

        $this->assertSame(0, $this->service->getEntryTaskN($lesson));
    }

    public function test_task_count_is_minus_one_for_entries_outside_the_lesson_section(): void
    {
        $article = Fakes::lesson([Fakes::taskDone('x')], sectionId: 2);

        $this->assertSame(-1, $this->service->getEntryTaskN($article));
        $this->assertSame(-1, $this->service->getChapterTaskN($article, 1));
    }

    public function test_counts_tasks_per_chapter(): void
    {
        $this->assertSame(2, $this->service->getChapterTaskN($this->lesson, 1));
        $this->assertSame(2, $this->service->getChapterTaskN($this->lesson, 2));
        $this->assertSame(0, $this->service->getChapterTaskN($this->lesson, 3));
        $this->assertSame(0, $this->service->getChapterTaskN($this->lesson, 99));
    }

    public function test_chapter_counts_add_up_to_lesson_count(): void
    {
        $sum = 0;
        for ($chapter = 1; $chapter <= 3; $chapter++) {
            $sum += $this->service->getChapterTaskN($this->lesson, $chapter);
        }

        $this->assertSame($this->service->getEntryTaskN($this->lesson), $sum);
    }

    public function test_builds_lesson_structure_by_chapter_and_task(): void
    {
        $this->assertSame([
            1 => [
                1 => 'Plug in the micro:bit',
                2 => ['q' => 'What is 2+2?', 'a' => 'Four'],
            ],
            2 => [
                1 => ['q' => 'Name the board', 'a' => 'micro:bit V2'],
                2 => ['q' => 'Pin for LED', 'a' => 'P0'],
            ],
            3 => [],
        ], $this->service->getLessonTasks($this->lesson));
    }

    public function test_lesson_structure_is_false_when_entry_has_no_lesson_blocks(): void
    {
        $entry = (object) ['lessonBlocks' => null];

        $this->assertFalse($this->service->getLessonTasks($entry));
        $this->assertFalse($this->service->getTaskAnswer($entry, 1, 1));
    }

    public function test_returns_answer_for_answerable_task(): void
    {
        $this->assertSame('Four', $this->service->getTaskAnswer($this->lesson, 1, 2));
        $this->assertSame('P0', $this->service->getTaskAnswer($this->lesson, 2, 2));
    }

    public function test_answer_is_false_for_plain_or_missing_tasks(): void
    {
        $this->assertFalse($this->service->getTaskAnswer($this->lesson, 1, 1)); // taskDone has no answer
        $this->assertFalse($this->service->getTaskAnswer($this->lesson, 1, 9));
        $this->assertFalse($this->service->getTaskAnswer($this->lesson, 9, 1));
    }

    public function test_obfuscates_letters_and_digits_but_keeps_other_characters(): void
    {
        $this->assertSame('∗∗∗∗', $this->service->getTaskAnswerObfuscated($this->lesson, 1, 2));
        $this->assertSame('∗∗∗∗∗:∗∗∗ ∗∗', $this->service->getTaskAnswerObfuscated($this->lesson, 2, 1));
    }

    public function test_obfuscated_answer_is_false_for_plain_or_missing_tasks(): void
    {
        $this->assertFalse($this->service->getTaskAnswerObfuscated($this->lesson, 1, 1));
        $this->assertFalse($this->service->getTaskAnswerObfuscated($this->lesson, 5, 5));
    }
}

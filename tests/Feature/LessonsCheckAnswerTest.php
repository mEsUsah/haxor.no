<?php
namespace Tests\Feature;

use PHPUnit\Framework\TestCase;
use craft\elements\Entry;
use mesusah\crafthaxor\Haxor;
use Tests\utils\HttpClient;

/** GET /actions/haxor/lessons/check-answer checks answers to lesson tasks. */
final class LessonsCheckAnswerTest extends TestCase
{
    use HttpClient;

    /** Base URL of the lesson's site; the frontend posts to "{baseUrl}actions/...". */
    private string $baseUrl = '';

    /** Finds a real lesson task that has an answer: [entryId, chapter, task, answer]. */
    private function answerableTask(): array
    {
        $lessons = Haxor::getInstance()->lessons;

        foreach (Entry::find()->section('lesson')->site('*')->all() as $entry) {
            foreach ($lessons->getLessonTasks($entry) ?: [] as $chapter => $tasks) {
                foreach ($tasks as $task => $value) {
                    if (is_array($value) && $value['a'] !== '') {
                        $this->baseUrl = $entry->site->getBaseUrl();
                        return [$entry->id, $chapter, $task, $value['a']];
                    }
                }
            }
        }

        $this->markTestSkipped('No lesson with an answerable task in the database.');
    }

    private function check(array $query): array
    {
        $response = $this->http()->get($this->baseUrl . 'actions/haxor/lessons/check-answer', ['query' => $query]);

        return [$response->getStatusCode(), (string) $response->getBody()];
    }

    public function test_correct_answer(): void
    {
        [$le, $ch, $t, $answer] = $this->answerableTask();

        $this->assertSame([200, 'correct'], $this->check(['le' => $le, 'ch' => $ch, 't' => $t, 'a' => $answer]));
    }

    public function test_answers_are_case_insensitive(): void
    {
        [$le, $ch, $t, $answer] = $this->answerableTask();

        $this->assertSame([200, 'correct'], $this->check(['le' => $le, 'ch' => $ch, 't' => $t, 'a' => strtoupper($answer)]));
        $this->assertSame([200, 'correct'], $this->check(['le' => $le, 'ch' => $ch, 't' => $t, 'a' => strtolower($answer)]));
    }

    public function test_wrong_answer(): void
    {
        [$le, $ch, $t] = $this->answerableTask();

        $this->assertSame([200, 'incorrect'], $this->check(['le' => $le, 'ch' => $ch, 't' => $t, 'a' => 'definitely wrong']));
    }

    public function test_unknown_lesson_or_task_is_never_correct(): void
    {
        [$le, $ch, $t, $answer] = $this->answerableTask();

        foreach ([
            ['le' => 999999999, 'ch' => $ch, 't' => $t, 'a' => $answer],
            ['le' => $le, 'ch' => 99, 't' => $t, 'a' => $answer],
            ['le' => $le, 'ch' => $ch, 't' => 99, 'a' => $answer],
        ] as $query) {
            [, $body] = $this->check($query);
            $this->assertNotContains($body, ['correct', 'incorrect'], json_encode($query));
        }
    }

    public function test_missing_parameters_are_rejected(): void
    {
        $this->answerableTask();
        [$status] = $this->check([]);

        $this->assertNotSame(200, $status);
    }
}

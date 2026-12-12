<?php
namespace Tests\Unit;

use PHPUnit\Framework\TestCase;
use mesusah\crafthaxor\services\ArticlesService;
use Tests\utils\Fakes;

final class ArticlesServiceIntroTest extends TestCase
{
    private function entryWithFirstBlock(?object $block): object
    {
        return (object) ['contentBlocks' => Fakes::query($block ? [$block] : [])];
    }

    private function textBlock(?string $html): object
    {
        return (object) [
            'type' => (object) ['handle' => 'text'],
            'text' => $html === null ? null : (object) ['rawContent' => $html],
        ];
    }

    public function test_intro_is_first_text_block_without_html(): void
    {
        $entry = $this->entryWithFirstBlock(
            $this->textBlock('<p>Hello <strong>hacker</strong></p><p>Second</p>')
        );

        $this->assertSame('Hello hackerSecond', (new ArticlesService())->getArticleIntro($entry));
    }

    public function test_intro_is_empty_when_first_block_is_not_text(): void
    {
        $entry = $this->entryWithFirstBlock((object) [
            'type' => (object) ['handle' => 'image'],
        ]);

        $this->assertSame('', (new ArticlesService())->getArticleIntro($entry));
    }

    public function test_intro_is_empty_when_text_block_is_empty(): void
    {
        $entry = $this->entryWithFirstBlock($this->textBlock(null));

        $this->assertSame('', (new ArticlesService())->getArticleIntro($entry));
    }
}

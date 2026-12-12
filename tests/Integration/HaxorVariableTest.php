<?php
namespace Tests\Integration;

use Craft;
use PHPUnit\Framework\TestCase;
use mesusah\crafthaxor\Haxor;
use mesusah\crafthaxor\variables\HaxorVariable;
use Tests\utils\CacheSnapshot;

final class HaxorVariableTest extends TestCase
{
    public function test_get_all_articles_returns_article_entries(): void
    {
        $this->assertEquals(
            array_map(fn($e) => $e->id, Haxor::getInstance()->articles->getAllArticles()),
            array_map(fn($e) => $e->id, (new HaxorVariable())->getAllArticles())
        );
    }

    public function test_article_json_ld_is_rendered_and_cached(): void
    {
        $entry = Haxor::getInstance()->articles->getAllArticles()[0];
        $key = 'haxor_article_json_ld_' . $entry->id;
        $snapshot = new CacheSnapshot([$key]);
        $cache = Craft::$app->getCache();

        try {
            $cache->delete($key);
            $json = (new HaxorVariable())->getArticleJsonLd($entry);

            $decoded = json_decode($json, true);
            $this->assertSame('Article', $decoded['@type']);
            $this->assertSame($entry->title, $decoded['headline']);
            $this->assertStringNotContainsString('\/', $json, 'slashes must not be escaped');
            $this->assertSame($decoded, $cache->get($key));

            $cache->set($key, ['@type' => 'Cached', 'url' => 'https://x/ø']);
            $this->assertSame(
                "{\n    \"@type\": \"Cached\",\n    \"url\": \"https://x/ø\"\n}",
                (new HaxorVariable())->getArticleJsonLd($entry)
            );
        } finally {
            $snapshot->restore();
        }
    }

    public function test_homepage_json_ld_is_rendered_and_cached(): void
    {
        $key = 'haxor_homepage_json_ld';
        $snapshot = new CacheSnapshot([$key]);
        $cache = Craft::$app->getCache();

        try {
            $cache->delete($key);
            $decoded = json_decode((new HaxorVariable())->getHomepageJsonLd(), true);

            $this->assertSame('CollectionPage', $decoded['@type']);
            $this->assertSame($decoded, $cache->get($key));

            $cache->set($key, ['@type' => 'Cached']);
            $this->assertSame(['@type' => 'Cached'], json_decode((new HaxorVariable())->getHomepageJsonLd(), true));
        } finally {
            $snapshot->restore();
        }
    }
}

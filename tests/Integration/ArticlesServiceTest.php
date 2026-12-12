<?php
namespace Tests\Integration;

use Craft;
use craft\helpers\App;
use PHPUnit\Framework\TestCase;
use mesusah\crafthaxor\services\ArticlesService;
use Tests\utils\CacheSnapshot;

final class ArticlesServiceTest extends TestCase
{
    private const CACHE_KEY = 'articles_get_all';

    private ArticlesService $service;
    private CacheSnapshot $snapshot;

    protected function setUp(): void
    {
        $this->snapshot = new CacheSnapshot([self::CACHE_KEY]);
        Craft::$app->getCache()->delete(self::CACHE_KEY);
        $this->service = new ArticlesService();
    }

    protected function tearDown(): void
    {
        $this->snapshot->restore();
    }

    public function test_can_get_all_articles(): void
    {
        $articles = $this->service->getAll();

        $this->assertIsArray($articles);
        $this->assertNotEmpty($articles);
        $this->assertCount(count($this->service->getAllArticles()), $articles);
    }

    public function test_only_lists_article_like_sections(): void
    {
        $allowed = ['articles', 'portfolio', 'ctfWriteups', 'aboutme', 'aboutblog'];

        foreach ($this->service->getAllArticles() as $entry) {
            $this->assertContains($entry->section->handle, $allowed);
        }
    }

    public function test_every_article_has_the_fields_the_frontpage_needs(): void
    {
        $siteUrl = rtrim(App::env('PRIMARY_SITE_URL'), '/');

        foreach ($this->service->getAll() as $article) {
            $this->assertSame(
                ['uuid', 'language', 'title', 'teaser', 'intro', 'subject', 'url', 'datePost', 'dateUpdate', 'image'],
                array_keys($article)
            );
            $this->assertMatchesRegularExpression('/^[0-9a-f-]{36}$/', $article['uuid']);
            $this->assertNotEmpty($article['title']);
            $this->assertNotEmpty($article['subject']);
            $this->assertStringStartsWith($siteUrl . '/', $article['url'], $article['title']);
            $this->assertMatchesRegularExpression('/^\d{4}-\d{2}-\d{2}$/', $article['datePost']);
            $this->assertMatchesRegularExpression('/^\d{4}-\d{2}-\d{2}$/', $article['dateUpdate']);
            $this->assertStringNotContainsString('<', $article['intro'], 'intro must be plain text');
        }
    }

    /**
     * Regression: thumbnails once came back null and stayed null in the cache,
     * so the frontpage showed no images.
     */
    public function test_articles_with_an_image_get_a_thumbnail_url(): void
    {
        $entries = [];
        foreach ($this->service->getAllArticles() as $entry) {
            $entries[$entry->uid] = $entry;
        }

        foreach ($this->service->getAll() as $article) {
            if (!$entries[$article['uuid']]->articleImage->one()) {
                $this->assertNull($article['image']);
                continue;
            }
            $this->assertIsString($article['image'], "Missing thumbnail for \"{$article['title']}\"");
            $this->assertStringContainsString('/_articleThumbnail/', $article['image']);
        }
    }

    public function test_result_is_cached(): void
    {
        $fresh = $this->service->getAll();
        $this->assertSame($fresh, Craft::$app->getCache()->get(self::CACHE_KEY));

        $fake = [['title' => 'from cache']];
        Craft::$app->getCache()->set(self::CACHE_KEY, $fake);

        $this->assertSame($fake, $this->service->getAll());
    }

    public function test_article_json_ld(): void
    {
        $entry = $this->service->getAllArticles()[0];
        $jsonLd = $this->service->getArticleJsonLd($entry);

        $this->assertSame('https://schema.org', $jsonLd['@context']);
        $this->assertSame('Article', $jsonLd['@type']);
        $this->assertSame($entry->title, $jsonLd['headline']);
        $this->assertSame($entry->teaser, $jsonLd['description']);
        $this->assertSame($entry->url, $jsonLd['mainEntityOfPage']['@id']);
        $this->assertSame($entry->site->language, $jsonLd['inLanguage']);
        $this->assertSame($entry->postDate->format(DATE_ATOM), $jsonLd['datePublished']);
        $this->assertSame($entry->postDate->format('Y'), $jsonLd['copyrightYear']);
        $this->assertNotEmpty($jsonLd['author']['name']);
        $this->assertSame($jsonLd['author'], $jsonLd['copyrightHolder']);
        $this->assertStringEndsWith('/android-chrome-512x512.png', $jsonLd['publisher']['logo']['url']);

        $this->assertSame('ImageObject', $jsonLd['image']['@type']);
        $this->assertSame(1000, $jsonLd['image']['width']);
        $this->assertSame(600, $jsonLd['image']['height']);
        $this->assertStringEndsWith('.webp', $jsonLd['image']['url']);

        $this->assertNotFalse(json_encode($jsonLd), 'JSON-LD must be encodable');
    }

    public function test_homepage_json_ld_lists_every_article_in_order(): void
    {
        $jsonLd = $this->service->getHomepageJsonLd();
        $items = $jsonLd['mainEntity']['itemListElement'];

        $this->assertSame('CollectionPage', $jsonLd['@type']);
        $this->assertSame('ItemList', $jsonLd['mainEntity']['@type']);
        $this->assertCount(count($this->service->getAllArticles()), $items);

        foreach ($items as $i => $item) {
            $this->assertSame('ListItem', $item['@type']);
            $this->assertSame($i + 1, $item['position']);
            $this->assertSame('Article', $item['item']['@type']);
        }
    }
}

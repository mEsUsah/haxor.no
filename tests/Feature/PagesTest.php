<?php
namespace Tests\Feature;

use Craft;
use PHPUnit\Framework\TestCase;
use mesusah\crafthaxor\Haxor;
use Tests\utils\CacheSnapshot;
use Tests\utils\HttpClient;

final class PagesTest extends TestCase
{
    use HttpClient;

    /** @return array[] decoded JSON-LD blocks on the page */
    private function jsonLd(string $html): array
    {
        preg_match_all('#<script type="application/ld\+json">(.*?)</script>#s', $html, $matches);

        return array_map(fn($json) => json_decode($json, true, flags: JSON_THROW_ON_ERROR), $matches[1]);
    }

    public function test_frontpage_renders_article_list_app_and_json_ld(): void
    {
        $response = $this->http()->get('/');
        $html = (string) $response->getBody();

        $this->assertSame(200, $response->getStatusCode());
        $this->assertStringContainsString('data-frontpage-filter-vue', $html);

        $types = array_column($this->jsonLd($html), '@type');
        $this->assertContains('CollectionPage', $types);
    }

    public function test_article_page_has_article_json_ld(): void
    {
        $entry = Haxor::getInstance()->articles->getAllArticles()[0];
        $html = (string) $this->http()->get($entry->url)->getBody();

        $articles = array_filter($this->jsonLd($html), fn($ld) => ($ld['@type'] ?? null) === 'Article');
        $this->assertCount(1, $articles);
        $this->assertSame($entry->title, array_values($articles)[0]['headline']);
    }

    public function test_sitemap_lists_every_article(): void
    {
        $response = $this->http()->get('/sitemap.xml');

        $this->assertSame(200, $response->getStatusCode());
        $this->assertStringStartsWith('application/xml', $response->getHeaderLine('Content-Type'));

        $xml = simplexml_load_string((string) $response->getBody());
        $this->assertNotFalse($xml, 'sitemap must be valid XML');

        $locs = [];
        foreach ($xml->url as $url) {
            $locs[] = (string) $url->loc;
            $this->assertNotEmpty((string) $url->lastmod);
        }

        foreach (Haxor::getInstance()->articles->getAllArticles() as $entry) {
            $this->assertContains($entry->url, $locs);
        }
    }

    public function test_unknown_page_returns_404(): void
    {
        $this->assertSame(404, $this->http()->get('/this-page-does-not-exist-' . uniqid())->getStatusCode());
    }

    public function test_thm_scoreboard_endpoint_serves_cached_scoreboard(): void
    {
        $key = md5('getTryHackMeScoreboard');
        $snapshot = new CacheSnapshot([$key]);
        $scoreboard = ['updated' => '2026-01-01T00:00:00+00:00', 'contries' => ['no'], 'scoreboard' => [['username' => 'tester', 'points' => 42]]];

        try {
            Craft::$app->getCache()->set($key, $scoreboard);
            $response = $this->http()->get('/actions/haxor/thm');

            $this->assertSame(200, $response->getStatusCode());
            $this->assertSame($scoreboard, json_decode((string) $response->getBody(), true));
        } finally {
            $snapshot->restore();
        }
    }
}

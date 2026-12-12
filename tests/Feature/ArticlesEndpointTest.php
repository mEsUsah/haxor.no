<?php
namespace Tests\Feature;

use PHPUnit\Framework\TestCase;
use mesusah\crafthaxor\Haxor;
use Tests\utils\HttpClient;

/** GET /actions/haxor/articles/all feeds the frontpage article list. */
final class ArticlesEndpointTest extends TestCase
{
    use HttpClient;

    private array $articles;

    protected function setUp(): void
    {
        $response = $this->http()->get('/actions/haxor/articles/all');

        $this->assertSame(200, $response->getStatusCode());
        $this->assertStringStartsWith('application/json', $response->getHeaderLine('Content-Type'));
        $this->articles = json_decode((string) $response->getBody(), true, flags: JSON_THROW_ON_ERROR);
    }

    public function test_lists_every_article(): void
    {
        $this->assertCount(count(Haxor::getInstance()->articles->getAllArticles()), $this->articles);
    }

    public function test_article_urls_resolve(): void
    {
        $client = $this->http();

        foreach (array_slice($this->articles, 0, 5) as $article) {
            $this->assertSame(200, $client->head($article['url'])->getStatusCode(), $article['url']);
        }
    }

    /** Regression: frontpage images were missing because every image was null. */
    public function test_thumbnails_are_present_and_load(): void
    {
        $images = array_filter(array_column($this->articles, 'image'));
        $this->assertNotEmpty($images, 'No article has a thumbnail');

        $client = $this->http();
        foreach (array_slice($images, 0, 5) as $url) {
            $response = $client->get($url);
            $this->assertSame(200, $response->getStatusCode(), $url);
            $this->assertStringStartsWith('image/', $response->getHeaderLine('Content-Type'), $url);
        }
    }
}

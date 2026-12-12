<?php
namespace Tests\Integration;

use Craft;
use PHPUnit\Framework\TestCase;
use mesusah\crafthaxor\services\HackerRankService;
use mesusah\crafthaxor\services\ThmService;
use mesusah\crafthaxor\variables\HackerRankVariable;
use mesusah\crafthaxor\variables\HaxorVariable;
use Tests\utils\CacheSnapshot;

/**
 * The TryHackMe and HackerRank services call external APIs and cache the
 * result for an hour. These tests only cover the cached path, so they never
 * hit the network.
 */
final class ScoreboardServicesTest extends TestCase
{
    private CacheSnapshot $snapshot;

    protected function setUp(): void
    {
        $this->snapshot = new CacheSnapshot([
            md5('getTryHackMeScoreboard'),
            md5('getTryHackMeScoreboardUpdated'),
            md5('getHackerRankScores'),
            md5('getHackerRankScoresUpdated'),
        ]);
    }

    protected function tearDown(): void
    {
        $this->snapshot->restore();
    }

    public function test_thm_scoreboard_is_served_from_cache(): void
    {
        $cached = ['updated' => '2026-01-01T00:00:00+00:00', 'contries' => ['no'], 'scoreboard' => [['username' => 'a', 'points' => 1]]];
        Craft::$app->getCache()->set(md5('getTryHackMeScoreboard'), $cached);

        $this->assertSame($cached, (new ThmService())->getScoreboard(['no']));
    }

    public function test_thm_update_time(): void
    {
        $cache = Craft::$app->getCache();

        $cache->delete(md5('getTryHackMeScoreboardUpdated'));
        $this->assertNull((new ThmService())->getScoreBoardUpdate());
        $this->assertNull((new HaxorVariable())->getScoreBoardUpdate());

        $cache->set(md5('getTryHackMeScoreboardUpdated'), '2026-01-01T00:00:00+00:00');
        $this->assertSame('2026-01-01T00:00:00+00:00', (new ThmService())->getScoreBoardUpdate());
        $this->assertSame('2026-01-01T00:00:00+00:00', (new HaxorVariable())->getScoreBoardUpdate());
    }

    public function test_hackerrank_scores_are_served_from_cache(): void
    {
        $cached = ['updated' => '2026-01-01T00:00:00+00:00', 'scores' => [['slug' => 'algorithms', 'name' => 'Algorithms']]];
        Craft::$app->getCache()->set(md5('getHackerRankScores'), $cached);

        $this->assertSame($cached, (new HackerRankService())->getScores('someone'));
        $this->assertSame($cached, (new HackerRankVariable())->getScores('someone'));
    }

    public function test_hackerrank_update_time(): void
    {
        $cache = Craft::$app->getCache();

        $cache->delete(md5('getHackerRankScoresUpdated'));
        $this->assertNull((new HackerRankService())->getScoresUpdate());

        $cache->set(md5('getHackerRankScoresUpdated'), '2026-01-01T00:00:00+00:00');
        $this->assertSame('2026-01-01T00:00:00+00:00', (new HackerRankService())->getScoresUpdate());
    }
}

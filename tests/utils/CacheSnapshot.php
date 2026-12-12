<?php
namespace Tests\utils;

use Craft;

/**
 * Tests share Craft's file cache with the running ddev site. Snapshot the keys
 * a test touches and put them back afterwards, so tests never leave fake data
 * (or a cold cache) behind on the dev site.
 */
final class CacheSnapshot
{
    private array $values = [];

    public function __construct(private array $keys)
    {
        $cache = Craft::$app->getCache();
        foreach ($keys as $key) {
            $this->values[$key] = $cache->get($key);
        }
    }

    public function restore(): void
    {
        $cache = Craft::$app->getCache();
        foreach ($this->values as $key => $value) {
            if ($value === false) {
                $cache->delete($key);
            } else {
                $cache->set($key, $value, 3600);
            }
        }
    }
}

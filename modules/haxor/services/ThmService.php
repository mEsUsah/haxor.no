<?php
/**
 * Site module for haxor.no
 *
 * @link      haxor.no
 * @copyright Copyright (c) 2021 Stanley Skarshaug
 */

namespace modules\haxor\services;

use modules\haxor\Haxor;

use Craft;
use craft\base\Component;

/**
 * ThmService
 *
 * All of your plugin’s business logic should go in services, including saving data,
 * retrieving data, etc. They provide APIs that your controllers, template variables,
 * and other plugins can interact with.
 *
 * https://craftcms.com/docs/plugins/services
 *
 * @author    Stanley Skarshaug
 * @package   Haxor
 * @since     1.0.0
 */
class ThmService extends Component
{
    // Private Properties
    // =========================================================================
    private $thmCacheDuration = 3600;

    // After a failed fetch, wait this long before asking TryHackMe again.
    private $thmRetryDuration = 600;

    // Public Methods
    // =========================================================================

    /**
     * When the scoreboard that is shown was fetched (ISO 8601), or null.
     *
     * From any other plugin file, call it like this:
     *
     *     Haxor::getInstance()->thm->getScoreBoardUpdate()
     *
     * @return string|null
     */
    public function getScoreBoardUpdate()
    {
        $cacheKey = md5("getTryHackMeScoreboardUpdated");
        $updatedTime = Craft::$app->cache->get($cacheKey);
        if ($updatedTime != null ) {
            return $updatedTime;
        }
        return null;
    }

    /**
     * The TryHackMe leaderboards of the given countries, merged and sorted by points:
     * ["updated" => ..., "contries" => [...], "scoreboard" => [...]].
     *
     * A fresh scoreboard is cached for an hour. If TryHackMe cannot be reached (it can
     * answer with a bot challenge instead of JSON), the last scoreboard that loaded is
     * returned with "stale" => true, or null if there has never been one.
     *
     * @param string[] $locations
     * @return array|null
     */
    public function getScoreboard($locations)
    {
        $cacheKey = md5("getTryHackMeScoreboard");
        $cachedData = Craft::$app->cache->get($cacheKey);
        if ($cachedData != null ) {
            return $cachedData;
        }

        $lastGoodKey = md5("getTryHackMeScoreboardLastGood");
        $failedKey = md5("getTryHackMeScoreboardFailed");
        if (Craft::$app->cache->get($failedKey)) {
            return $this->stale(Craft::$app->cache->get($lastGoodKey));
        }

        $returnArray = [
            "updated" => date("c"),
            "contries" => array(),
            "scoreboard" => array()
        ];

        foreach ($locations as $location) {
            $ranks = $this->fetchLeaderboard($location);
            if ($ranks === null) {
                Craft::$app->cache->set($failedKey, true, $this->thmRetryDuration);
                return $this->stale(Craft::$app->cache->get($lastGoodKey));
            }

            array_push($returnArray["contries"], $location);
            foreach ($ranks as $rank){
                array_push($returnArray["scoreboard"], $rank);
            }
        }

        usort($returnArray["scoreboard"], function ($item1, $item2) {
            return $item2['points'] <=> $item1['points'];
        });

        // Without expiry: while TryHackMe is unreachable it dates the last good scoreboard.
        Craft::$app->cache->set(md5("getTryHackMeScoreboardUpdated"), $returnArray["updated"], 0);
        Craft::$app->cache->set($cacheKey, $returnArray, $this->thmCacheDuration);
        // Kept without expiry, to fall back on while TryHackMe cannot be reached.
        Craft::$app->cache->set($lastGoodKey, $returnArray, 0);
        return $returnArray;
    }

    // Private Methods
    // =========================================================================

    /**
     * The users on TryHackMe's all-time leaderboard for one country, or null if the
     * request failed or did not answer with the expected JSON.
     *
     * @param string $location
     * @return array|null
     */
    private function fetchLeaderboard($location)
    {
        $url = "https://tryhackme.com/api/v2/leaderboards/general?period=all&country=" . $location;
        $_h = curl_init();
        curl_setopt($_h, CURLOPT_HEADER, false);
        curl_setopt($_h, CURLOPT_RETURNTRANSFER, 1);
        curl_setopt($_h, CURLOPT_HTTPGET, 1);
        curl_setopt($_h, CURLOPT_URL, $url );
        curl_setopt($_h, CURLOPT_DNS_USE_GLOBAL_CACHE, false );
        curl_setopt($_h, CURLOPT_DNS_CACHE_TIMEOUT, 2 );
        curl_setopt($_h, CURLOPT_CONNECTTIMEOUT, 5);
        curl_setopt($_h, CURLOPT_TIMEOUT, 10);

        $body = curl_exec($_h);
        $status = curl_getinfo($_h, CURLINFO_HTTP_CODE);
        $curlError = curl_error($_h);
        curl_close($_h);

        $result = is_string($body) ? json_decode($body, true) : null;
        $users = $result["data"]["users"] ?? null;
        if ($status !== 200 || !is_array($users)) {
            Craft::warning(
                "TryHackMe leaderboard for '$location' failed: HTTP $status" . ($curlError ? ", $curlError" : ""),
                __METHOD__
            );
            return null;
        }
        return $users;
    }

    /**
     * A last good scoreboard marked as out of date, or null if there is none.
     *
     * @param array|false|null $scoreboard
     * @return array|null
     */
    private function stale($scoreboard)
    {
        if (!is_array($scoreboard)) {
            return null;
        }
        $scoreboard["stale"] = true;
        return $scoreboard;
    }
}

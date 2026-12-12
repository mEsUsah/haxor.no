<?php
namespace Tests\utils;

use craft\helpers\App;
use GuzzleHttp\Client;

/** HTTP client for the running ddev site. Never throws on 4xx/5xx. */
trait HttpClient
{
    protected function http(): Client
    {
        return new Client([
            'base_uri' => App::env('PRIMARY_SITE_URL'),
            'timeout' => 30.0,
            'verify' => false,
            'http_errors' => false,
            'allow_redirects' => false,
        ]);
    }
}

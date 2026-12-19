<?php
/**
 * Yii Application Config
 *
 * Edit this file at your own risk!
 */

use modules\authlog\AuthLog;
use modules\haxor\Haxor;

return [
    'modules' => [
        'haxor' => Haxor::class,
        // Logs failed logins to /var/log/auth-fail/craft.log for fail2ban
        'authlog' => AuthLog::class,
    ],
    'bootstrap' => ['haxor', 'authlog'],
];

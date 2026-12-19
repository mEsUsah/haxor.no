<?php

namespace modules\authlog;

use Craft;
use craft\controllers\UsersController;
use craft\events\LoginFailureEvent;
use yii\base\Event;
use yii\base\Module;

/**
 * Writes one line per failed login to a log file that fail2ban watches.
 *
 * The file is named after the Linux user PHP runs as, such as
 * /var/log/auth-fail/haxorwww.log for the haxorwww PHP-FPM pool.
 */
class AuthLog extends Module
{
    private const LOG_DIR = '/var/log/auth-fail';

    public function init(): void
    {
        parent::init();

        Event::on(
            UsersController::class,
            UsersController::EVENT_LOGIN_FAILURE,
            function (LoginFailureEvent $event) {
                $ip = Craft::$app->getRequest()->getUserIP();

                // Never write anything we can't prove is an IP address
                if (!filter_var($ip, FILTER_VALIDATE_IP)) {
                    return;
                }

                $logFile = self::logFile();
                if ($logFile === null) {
                    Craft::warning('Could not tell which user PHP runs as', __METHOD__);
                    return;
                }

                $line = sprintf("%s AUTH_FAIL ip=%s app=craft\n", gmdate('Y-m-d H:i:s'), $ip);

                if (@file_put_contents($logFile, $line, FILE_APPEND | LOCK_EX) === false) {
                    Craft::warning('Could not write to ' . $logFile, __METHOD__);
                }
            }
        );
    }

    /**
     * The log file of the user PHP runs as, or null if that user is unknown.
     */
    private static function logFile(): ?string
    {
        // The user the process runs as, not the owner of the script
        $user = function_exists('posix_geteuid')
            ? (posix_getpwuid(posix_geteuid())['name'] ?? null)
            : null;

        // Only plain user names, so the path can't escape the log directory
        if (!is_string($user) || !preg_match('/^[a-z_][a-z0-9_-]*$/', $user)) {
            return null;
        }

        return self::LOG_DIR . '/' . $user . '.log';
    }
}

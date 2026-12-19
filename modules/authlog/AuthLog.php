<?php

namespace modules\authlog;

use Craft;
use craft\controllers\UsersController;
use craft\events\LoginFailureEvent;
use yii\base\Event;
use yii\base\Module;

/**
 * Writes one line per failed login to a log file that fail2ban watches.
 */
class AuthLog extends Module
{
    private const LOG_FILE = '/var/log/auth-fail/craft.log';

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

                $line = sprintf("%s AUTH_FAIL ip=%s app=craft\n", gmdate('Y-m-d H:i:s'), $ip);

                if (@file_put_contents(self::LOG_FILE, $line, FILE_APPEND | LOCK_EX) === false) {
                    Craft::warning('Could not write to ' . self::LOG_FILE, __METHOD__);
                }
            }
        );
    }
}

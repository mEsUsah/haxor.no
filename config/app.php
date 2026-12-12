<?php
/**
 * Yii Application Config
 *
 * Edit this file at your own risk!
 */

use modules\haxor\Haxor;

return [
    'modules' => [
        'haxor' => Haxor::class,
    ],
    'bootstrap' => ['haxor'],
];

<?php
/**
 * haxor plugin for Craft CMS
 *
 * Plugin for haxor.no
 *
 * @link      haxor.no
 * @copyright Copyright (c) 2021 Stanley Skarshaug
 */

namespace mesusah\crafthaxor;

use mesusah\crafthaxor\services\ArticlesService;
use mesusah\crafthaxor\services\LessonsService;
use mesusah\crafthaxor\services\ThmService;
use mesusah\crafthaxor\services\HackerRankService;
use mesusah\crafthaxor\variables\HaxorVariable;
use mesusah\crafthaxor\variables\LessonVariable;
use mesusah\crafthaxor\variables\HackerRankVariable;

use Craft;
use craft\base\Plugin;
use craft\web\twig\variables\CraftVariable;
use craft\elements\Entry;
use craft\events\ModelEvent;
use craft\helpers\ElementHelper;

use yii\base\Event;

/**
 * @author    Stanley Skarshaug
 * @package   Haxor
 * @since     1.0.0
 */
class Haxor extends Plugin
{
    /**
     * @var Haxor
     */
    public static $plugin;

    public string $schemaVersion = '1.0.0';

    public bool $hasCpSettings = false;

    public bool $hasCpSection = false;

    public function init()
    {
        parent::init();
        self::$plugin = $this;

        $this->setComponents([
            'lessons' => LessonsService::class,
            'articles' => ArticlesService::class,
            'thm' => ThmService::class,
            'hackerRank' => HackerRankService::class,
        ]);

        // Template variables: craft.haxor, craft.haxorLesson, craft.hackerRank
        Event::on(
            CraftVariable::class,
            CraftVariable::EVENT_INIT,
            function (Event $event) {
                /** @var CraftVariable $variable */
                $variable = $event->sender;
                $variable->set('haxor', HaxorVariable::class);
                $variable->set('haxorLesson', LessonVariable::class);
                $variable->set('hackerRank', HackerRankVariable::class);
            }
        );

        // Clear cache when entries are saved
        Event::on(
            Entry::class,
            Entry::EVENT_AFTER_SAVE, static function (ModelEvent $event) {
                $entry = $event->sender;
                if(ElementHelper::isDraftOrRevision($entry)){
                    return;
                }

                Craft::$app->getCache()->delete('articles_get_all');
                Craft::$app->getCache()->delete('haxor_article_json_ld_' . $entry->id);
                Craft::$app->getCache()->delete('haxor_homepage_json_ld');
            }
        );
    }
}

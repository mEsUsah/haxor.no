<?php
/**
 * Site module for haxor.no
 *
 * @link      haxor.no
 * @copyright Copyright (c) 2021 Stanley Skarshaug
 */

namespace modules\haxor;

use modules\haxor\services\ArticlesService;
use modules\haxor\services\LessonsService;
use modules\haxor\services\ThmService;
use modules\haxor\services\HackerRankService;
use modules\haxor\variables\HaxorVariable;
use modules\haxor\variables\LessonVariable;
use modules\haxor\variables\HackerRankVariable;

use Craft;
use craft\web\twig\variables\CraftVariable;
use craft\elements\Entry;
use craft\events\ModelEvent;
use craft\helpers\ElementHelper;

use yii\base\Event;
use yii\base\Module;

/**
 * Registered and bootstrapped in config/app.php as "haxor", so controller
 * actions live at actions/haxor/<controller>/<action>.
 *
 * @property-read ArticlesService $articles
 * @property-read LessonsService $lessons
 * @property-read ThmService $thm
 * @property-read HackerRankService $hackerRank
 *
 * @author    Stanley Skarshaug
 */
class Haxor extends Module
{
    public function init()
    {
        Craft::setAlias('@modules/haxor', __DIR__);

        // The module only has web controllers
        if (Craft::$app->getRequest()->getIsConsoleRequest()) {
            $this->controllerNamespace = 'modules\\haxor\\console\\controllers';
        } else {
            $this->controllerNamespace = 'modules\\haxor\\controllers';
        }

        parent::init();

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

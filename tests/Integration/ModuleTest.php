<?php
namespace Tests\Integration;

use Craft;
use PHPUnit\Framework\TestCase;
use craft\elements\Entry;
use craft\events\ModelEvent;
use craft\web\twig\variables\CraftVariable;
use modules\haxor\Haxor;
use modules\haxor\services\ArticlesService;
use modules\haxor\services\HackerRankService;
use modules\haxor\services\LessonsService;
use modules\haxor\services\ThmService;
use modules\haxor\variables\HackerRankVariable;
use modules\haxor\variables\HaxorVariable;
use modules\haxor\variables\LessonVariable;
use Tests\utils\CacheSnapshot;
use yii\base\Event;

final class ModuleTest extends TestCase
{
    public function test_module_is_bootstrapped(): void
    {
        $this->assertInstanceOf(Haxor::class, Craft::$app->getModule('haxor', false));
        $this->assertSame(Craft::$app->getModule('haxor'), Haxor::getInstance());
    }

    public function test_old_plugin_is_gone(): void
    {
        $this->assertNull(Craft::$app->getPlugins()->getPlugin('haxor'));
        $this->assertFalse(Craft::$app->getPlugins()->isPluginInstalled('haxor'));
    }

    public function test_registers_services(): void
    {
        $plugin = Haxor::getInstance();

        $this->assertInstanceOf(ArticlesService::class, $plugin->articles);
        $this->assertInstanceOf(LessonsService::class, $plugin->lessons);
        $this->assertInstanceOf(ThmService::class, $plugin->thm);
        $this->assertInstanceOf(HackerRankService::class, $plugin->hackerRank);
    }

    public function test_registers_template_variables(): void
    {
        $craft = new CraftVariable();

        $this->assertInstanceOf(HaxorVariable::class, $craft->haxor);
        $this->assertInstanceOf(LessonVariable::class, $craft->haxorLesson);
        $this->assertInstanceOf(HackerRankVariable::class, $craft->hackerRank);
    }

    private const SAVE_KEYS = ['articles_get_all', 'haxor_homepage_json_ld'];

    private function triggerAfterSave(Entry $entry): void
    {
        Event::trigger($entry, Entry::EVENT_AFTER_SAVE, new ModelEvent());
    }

    public function test_saving_an_entry_clears_article_caches(): void
    {
        $entry = Haxor::getInstance()->articles->getAllArticles()[0];
        $keys = [...self::SAVE_KEYS, 'haxor_article_json_ld_' . $entry->id];
        $snapshot = new CacheSnapshot($keys);
        $cache = Craft::$app->getCache();

        try {
            foreach ($keys as $key) {
                $cache->set($key, ['stale']);
            }

            $this->triggerAfterSave($entry);

            foreach ($keys as $key) {
                $this->assertFalse($cache->get($key), "$key should be cleared");
            }
        } finally {
            $snapshot->restore();
        }
    }

    public function test_saving_a_draft_keeps_article_caches(): void
    {
        $draft = clone Haxor::getInstance()->articles->getAllArticles()[0];
        $draft->draftId = PHP_INT_MAX;
        $keys = [...self::SAVE_KEYS, 'haxor_article_json_ld_' . $draft->id];
        $snapshot = new CacheSnapshot($keys);
        $cache = Craft::$app->getCache();

        try {
            foreach ($keys as $key) {
                $cache->set($key, ['stale']);
            }

            $this->triggerAfterSave($draft);

            foreach ($keys as $key) {
                $this->assertSame(['stale'], $cache->get($key), "$key should survive a draft save");
            }
        } finally {
            $snapshot->restore();
        }
    }
}

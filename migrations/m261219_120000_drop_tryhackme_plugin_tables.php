<?php

namespace craft\contentmigrations;

use craft\db\Migration;

/**
 * Drops the tables of the removed TryHackMe plugin (mesusah/craft-tryhackme).
 *
 * The plugin's package is gone by the time `craft up` runs, so applying the
 * project config can only delete its plugins and migrations rows, not run its
 * own uninstall. This removes what that uninstall would have.
 */
class m261219_120000_drop_tryhackme_plugin_tables extends Migration
{
    public function safeUp(): bool
    {
        // Children before parents, for the foreign keys.
        $this->dropTableIfExists('{{%tryhackme_user_score}}');
        $this->dropTableIfExists('{{%tryhackme_user_rank}}');
        $this->dropTableIfExists('{{%tryhackme_user}}');
        $this->dropTableIfExists('{{%tryhackme_country}}');

        return true;
    }

    public function safeDown(): bool
    {
        echo "m261219_120000_drop_tryhackme_plugin_tables cannot be reverted.\n";
        return false;
    }
}

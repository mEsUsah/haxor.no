import { defineConfig } from 'vitest/config';
import vue from '@vitejs/plugin-vue';

// Separate from vite.config.js, which reads .env and sets up the dev server/HMR.
export default defineConfig({
    plugins: [vue()],
    resolve: {
        extensions: ['.js', '.vue', '.json'],
        alias: [
            // Same as production: the full build with the runtime template compiler is needed
            // for the in-DOM templates used by frontpageFilters.js and thmList.js.
            { find: /^vue$/, replacement: 'vue/dist/vue.esm-bundler.js' },
        ],
    },
    test: {
        environment: 'jsdom',
        include: ['tests/js/**/*.test.js'],
        setupFiles: ['tests/js/setup.js'],
        restoreMocks: true,
        server: {
            deps: {
                // Inline so it shares the aliased Vue instance with the code under test.
                inline: ['@vue/test-utils'],
            },
        },
        coverage: {
            provider: 'v8',
            include: ['resources/js/**/*.{js,vue}'],
            reporter: ['text', 'html'],
        },
    },
});

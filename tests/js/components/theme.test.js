import { describe, it, expect, vi, afterEach } from 'vitest';
import { importFresh, click } from '../helpers.js';

// Mirrors the "Dark mode" switch in the menu (templates/partials/header.twig).
const button = `<button type="button" role="switch" data-theme-toggle aria-checked="false"></button>`;

// jsdom has no matchMedia: stand in for the device's colour setting.
let listeners = [];
function deviceTheme(theme) {
    const query = { matches: theme === 'dark', addEventListener: (type, fn) => listeners.push(fn) };
    window.matchMedia = vi.fn(() => query);
    return {
        change(next) {
            query.matches = next === 'dark';
            listeners.forEach((fn) => fn());
        },
    };
}

// A fresh copy of the module with the given page; returns all its exports.
const load = async (html = button) => {
    await importFresh('/resources/js/components/theme.js', html);
    return import('/resources/js/components/theme.js');
};
const root = document.documentElement;
const $ = (s) => document.querySelector(s);

afterEach(() => {
    delete root.dataset.theme;
    delete window.matchMedia;
    listeners = [];
});

describe('theme', () => {
    it('follows the device when nothing is chosen', async () => {
        deviceTheme('dark');
        const theme = await load();
        theme.default.init();

        expect(theme.currentTheme()).toBe('dark');
        expect(root.dataset.theme).toBeUndefined();
        expect($('[data-theme-toggle]').getAttribute('aria-checked')).toBe('true');
    });

    it('switches to the other theme and remembers the choice', async () => {
        deviceTheme('light');
        const theme = await load();
        theme.default.init();

        click($('[data-theme-toggle]'));
        expect(root.dataset.theme).toBe('dark');
        expect(localStorage.getItem('theme')).toBe('dark');
        expect($('[data-theme-toggle]').getAttribute('aria-checked')).toBe('true');
    });

    it('forgets the choice when switching back to the device theme', async () => {
        deviceTheme('light');
        const theme = await load();
        theme.default.init();

        click($('[data-theme-toggle]'));
        click($('[data-theme-toggle]'));
        expect(root.dataset.theme).toBeUndefined();
        expect(localStorage.getItem('theme')).toBeNull();
        expect($('[data-theme-toggle]').getAttribute('aria-checked')).toBe('false');
    });

    it('keeps a choice restored by the layout script over the device theme', async () => {
        deviceTheme('dark');
        root.dataset.theme = 'light';
        const theme = await load();
        theme.default.init();

        expect(theme.currentTheme()).toBe('light');
        expect($('[data-theme-toggle]').getAttribute('aria-checked')).toBe('false');
    });

    it('announces every change with a themechange event', async () => {
        const device = deviceTheme('light');
        const theme = await load();
        theme.default.init();
        const seen = [];
        document.addEventListener('themechange', (e) => seen.push(e.detail.theme));

        click($('[data-theme-toggle]'));
        click($('[data-theme-toggle]'));
        device.change('dark');
        expect(seen).toEqual(['dark', 'light', 'dark']);
    });

    it('ignores device changes while a theme is chosen', async () => {
        const device = deviceTheme('light');
        const theme = await load();
        theme.default.init();
        click($('[data-theme-toggle]'));
        const seen = [];
        document.addEventListener('themechange', (e) => seen.push(e.detail.theme));

        device.change('dark');
        expect(seen).toEqual([]);
    });

    it('works without matchMedia and without a button', async () => {
        const theme = await load('');
        expect(() => theme.default.init()).not.toThrow();
        expect(theme.currentTheme()).toBe('light');
    });
});

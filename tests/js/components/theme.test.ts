import { describe, it, expect, vi, afterEach } from 'vitest';
import { importModuleFresh, click, $ } from '../helpers';

// Mirrors the "Dark mode" switch in the menu (templates/partials/header.twig).
const button = `<button type="button" role="switch" data-theme-toggle aria-checked="false"></button>`;

type Theme = 'light' | 'dark';

// jsdom has no matchMedia: stand in for the device's colour setting.
let listeners: (() => void)[] = [];
function deviceTheme(theme: Theme) {
    const query = { matches: theme === 'dark', addEventListener: (_type: string, fn: () => void) => listeners.push(fn) };
    Object.defineProperty(window, 'matchMedia', { value: vi.fn(() => query), configurable: true, writable: true });
    return {
        change(next: Theme) {
            query.matches = next === 'dark';
            listeners.forEach((fn) => fn());
        },
    };
}

// A fresh copy of the module with the given page; returns all its exports.
const load = (html = button) => importModuleFresh(() => import('../../../resources/js/components/theme'), html);
const root = document.documentElement;

afterEach(() => {
    delete root.dataset['theme'];
    Reflect.deleteProperty(window, 'matchMedia');
    listeners = [];
});

describe('theme', () => {
    it('follows the device when nothing is chosen', async () => {
        deviceTheme('dark');
        const theme = await load();
        theme.default.init();

        expect(theme.currentTheme()).toBe('dark');
        expect(root.dataset['theme']).toBeUndefined();
        expect($('[data-theme-toggle]').getAttribute('aria-checked')).toBe('true');
    });

    it('switches to the other theme and remembers the choice', async () => {
        deviceTheme('light');
        const theme = await load();
        theme.default.init();

        click($('[data-theme-toggle]'));
        expect(root.dataset['theme']).toBe('dark');
        expect(localStorage.getItem('theme')).toBe('dark');
        expect($('[data-theme-toggle]').getAttribute('aria-checked')).toBe('true');
    });

    it('remembers switching back to the device theme', async () => {
        const device = deviceTheme('light');
        const theme = await load();
        theme.default.init();

        click($('[data-theme-toggle]'));
        click($('[data-theme-toggle]'));
        expect(root.dataset['theme']).toBe('light');
        expect(localStorage.getItem('theme')).toBe('light');
        expect($('[data-theme-toggle]').getAttribute('aria-checked')).toBe('false');

        // Stays light when the device turns dark later.
        device.change('dark');
        expect(theme.currentTheme()).toBe('light');
    });

    it('remembers light mode chosen on a dark device', async () => {
        deviceTheme('dark');
        const theme = await load();
        theme.default.init();

        click($('[data-theme-toggle]'));
        expect(root.dataset['theme']).toBe('light');
        expect(localStorage.getItem('theme')).toBe('light');
    });

    it('keeps a choice restored by the layout script over the device theme', async () => {
        deviceTheme('dark');
        root.dataset['theme'] = 'light';
        const theme = await load();
        theme.default.init();

        expect(theme.currentTheme()).toBe('light');
        expect($('[data-theme-toggle]').getAttribute('aria-checked')).toBe('false');
    });

    it('announces every change with a themechange event', async () => {
        const device = deviceTheme('light');
        const theme = await load();
        theme.default.init();
        const seen: Theme[] = [];
        document.addEventListener('themechange', (e) => seen.push(e.detail.theme));

        device.change('dark');
        click($('[data-theme-toggle]'));
        click($('[data-theme-toggle]'));
        expect(seen).toEqual(['dark', 'light', 'dark']);
    });

    it('ignores device changes while a theme is chosen', async () => {
        const device = deviceTheme('light');
        const theme = await load();
        theme.default.init();
        click($('[data-theme-toggle]'));
        const seen: Theme[] = [];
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

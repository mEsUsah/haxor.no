import { describe, it, expect, afterEach } from 'vitest';
import { importFresh, click, $ } from '../helpers';

// Mirrors templates/partials/header.twig and the sidebar in components/contentBlocks.twig.
const header = `
    <header data-header class="active">
        <button type="button" data-menu-button aria-expanded="false" aria-controls="site-menu"></button>
        <div data-menu-backdrop></div>
        <aside id="site-menu" data-site-menu></aside>
    </header>
`;
const sidebar = `<div data-article-sidebar></div>`;

const load = (html: string) => importFresh(() => import('../../../resources/js/components/menu'), html);
const active = (s: string) => $(s).classList.contains('is-active');

function scrollTo(y: number): void {
    Object.defineProperty(window, 'pageYOffset', { value: y, configurable: true, writable: true });
    document.documentElement.scrollTop = y;
    window.dispatchEvent(new Event('scroll'));
}

afterEach(() => {
    Object.defineProperty(window, 'pageYOffset', { value: 0, configurable: true, writable: true });
    document.documentElement.scrollTop = 0;
});

describe('menu', () => {
    it('opens and closes the menu from the header button', async () => {
        (await load(header)).init();
        const button = $('[data-menu-button]');

        click(button);
        expect(active('[data-menu-button]')).toBe(true);
        expect(active('[data-site-menu]')).toBe(true);
        expect(active('[data-menu-backdrop]')).toBe(true);
        expect(button.getAttribute('aria-expanded')).toBe('true');

        click(button);
        expect(active('[data-menu-button]')).toBe(false);
        expect(active('[data-site-menu]')).toBe(false);
        expect(active('[data-menu-backdrop]')).toBe(false);
        expect(button.getAttribute('aria-expanded')).toBe('false');
    });

    it('closes the menu when the backdrop is clicked', async () => {
        (await load(header)).init();
        click($('[data-menu-button]'));
        click($('[data-menu-backdrop]'));
        expect(active('[data-site-menu]')).toBe(false);
    });

    it('closes the menu on Escape and returns focus to the button', async () => {
        (await load(header)).init();
        click($('[data-menu-button]'));
        document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
        expect(active('[data-site-menu]')).toBe(false);
        expect(document.activeElement).toBe($('[data-menu-button]'));
    });

    it('close() closes an open menu', async () => {
        const menu = await load(header);
        menu.init();
        click($('[data-menu-button]'));
        menu.close();
        expect(active('[data-site-menu]')).toBe(false);
        expect(active('[data-menu-backdrop]')).toBe(false);
    });

    it('hides the header and sidebar when scrolling down past the header', async () => {
        (await load(header + sidebar)).init();
        $('[data-article-sidebar]').classList.add('menuOpen');

        scrollTo(300);

        expect($('[data-header]').classList.contains('active')).toBe(false);
        expect($('[data-article-sidebar]').classList.contains('menuOpen')).toBe(false);
    });

    it('shows the header and sidebar again when scrolling up', async () => {
        (await load(header + sidebar)).init();
        scrollTo(500);
        scrollTo(400);

        expect($('[data-header]').classList.contains('active')).toBe(true);
        expect($('[data-article-sidebar]').classList.contains('menuOpen')).toBe(true);
    });

    it('ignores small scroll reversals', async () => {
        (await load(header)).init();
        scrollTo(500);
        scrollTo(495);
        expect($('[data-header]').classList.contains('active')).toBe(false);
    });

    it('keeps the header visible within its own height', async () => {
        (await load(header)).init();
        scrollTo(60);
        expect($('[data-header]').classList.contains('active')).toBe(true);
    });

    it('keeps a header with the admin bar visible within its taller height', async () => {
        (await load(header)).init();
        Object.defineProperty($('[data-header]'), 'offsetHeight', { configurable: true, value: 103 });
        scrollTo(90);
        expect($('[data-header]').classList.contains('active')).toBe(true);
    });

    it('keeps the header visible while the menu is open, even when scrolling down', async () => {
        (await load(header)).init();
        click($('[data-menu-button]'));
        scrollTo(1000);
        expect($('[data-header]').classList.contains('active')).toBe(true);
    });

    it('works on pages without a sidebar', async () => {
        (await load(header)).init();
        expect(() => scrollTo(700)).not.toThrow();
        expect($('[data-header]').classList.contains('active')).toBe(false);
    });

    it('does nothing without header markup', async () => {
        const menu = await load('<main></main>');
        expect(() => menu.init()).not.toThrow();
        expect(() => scrollTo(700)).not.toThrow();
        expect(() => menu.close()).not.toThrow();
    });
});

import { describe, it, expect, afterEach } from 'vitest';
import { importFresh, click } from '../helpers.js';

// Mirrors templates/partials/header.twig and the sidebar in components/contentBlocks.twig.
const header = `
    <header data-header class="active">
        <button class="hamburger hamburger--collapse" type="button" data-menu-button data-button-accordian="hamburger-menu"></button>
        <div class="menu__wrapper" data-target-accordian="hamburger-menu"></div>
    </header>
`;
const sidebar = `<div class="article__sidebar lesson"></div>`;

const load = (html) => importFresh('/resources/js/components/menu.js', html);
const $ = (s) => document.querySelector(s);

function scrollTo(y) {
    Object.defineProperty(window, 'pageYOffset', { value: y, configurable: true, writable: true });
    document.documentElement.scrollTop = y;
    window.dispatchEvent(new Event('scroll'));
}

afterEach(() => {
    Object.defineProperty(window, 'pageYOffset', { value: 0, configurable: true, writable: true });
    document.documentElement.scrollTop = 0;
});

describe('menu', () => {
    // Note: templates never render [data-menu-content], so in production this listener is never
    // attached — the hamburger is toggled by accordian.js via data-button-accordian instead.
    it('toggles the hamburger button on click when [data-menu-content] exists', async () => {
        (await load(header.replace('data-target-accordian="hamburger-menu"', 'data-target-accordian="hamburger-menu" data-menu-content'))).init();
        const button = $('[data-menu-button]');

        click(button);
        expect(button.classList.contains('is-active')).toBe(true);
        click(button);
        expect(button.classList.contains('is-active')).toBe(false);
    });

    it('hides the header and sidebar when scrolling down past 100px', async () => {
        (await load(header + sidebar)).init();
        $('.article__sidebar').classList.add('menuOpen');

        scrollTo(300);

        expect($('[data-header]').classList.contains('active')).toBe(false);
        expect($('.article__sidebar').classList.contains('menuOpen')).toBe(false);
    });

    it('shows the header and sidebar again when scrolling up', async () => {
        (await load(header + sidebar)).init();
        scrollTo(500);
        scrollTo(400);

        expect($('[data-header]').classList.contains('active')).toBe(true);
        expect($('.article__sidebar').classList.contains('menuOpen')).toBe(true);
    });

    it('keeps the header visible within the first 100px', async () => {
        (await load(header)).init();
        scrollTo(80);
        expect($('[data-header]').classList.contains('active')).toBe(true);
    });

    it('does not wire the hamburger without [data-menu-content] (real header markup)', async () => {
        (await load(header)).init();
        click($('[data-menu-button]'));
        expect($('[data-menu-button]').classList.contains('is-active')).toBe(false);
    });

    it('keeps the header visible while the menu is open, even when scrolling down', async () => {
        (await load(header)).init();
        $('[data-menu-button]').classList.add('is-active'); // set by accordian.js in production
        scrollTo(1000);
        expect($('[data-header]').classList.contains('active')).toBe(true);
    });

    it('works on pages without a sidebar', async () => {
        (await load(header)).init();
        expect(() => scrollTo(700)).not.toThrow();
        expect($('[data-header]').classList.contains('active')).toBe(false);
    });

    it('init does not throw without header markup', async () => {
        const menu = await load('<main></main>');
        expect(() => menu.init()).not.toThrow();
        // NOTE: a subsequent scroll event would throw (no null check on the hamburger/header in
        // the scroll handler) — see report. Every real page renders the header, so not asserted.
    });
});

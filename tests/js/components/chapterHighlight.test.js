import { describe, it, expect, vi } from 'vitest';
import { importFresh, click } from '../helpers.js';

// Mirrors the sidebar in templates/components/contentBlocks.twig, the chapter blocks in
// components/contentBlocks/chapter.twig and the chapter menu in partials/header.twig.
const markup = `
    <button data-menu-button class="is-active"></button>
    <div data-menu-backdrop class="is-active"></div>
    <div data-site-menu class="is-active">
        <a href="#" data-chapter-button-menu="0" class="active">Intro</a>
        <a href="#ch_1" data-chapter-button-menu="1">One</a>
        <a href="#ch_2" data-chapter-button-menu="2">Two</a>
    </div>
    <div class="article__sidebar">
        <a href="#" data-chapter-button="0" class="active">Intro</a>
        <a href="#ch_1" data-chapter-button="1">One</a>
        <a href="#ch_2" data-chapter-button="2">Two</a>
    </div>
    <div class="chapter__wrapper" data-chapter-target="1" id="ch_1"></div>
    <div class="chapter__wrapper" data-chapter-target="2" id="ch_2"></div>
`;

const load = (html = markup) => importFresh('/resources/js/components/chapterHighlight.js', html);
const $ = (s) => document.querySelector(s);

function placeChapters(tops) {
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function () {
        const id = this.getAttribute('data-chapter-target');
        return { top: tops[id] ?? 5000 };
    });
}

const activeSidebar = () => [...document.querySelectorAll('[data-chapter-button].active')].map((a) => a.dataset.chapterButton);

describe('chapterHighlight', () => {
    it('highlights the chapter in the top third of the viewport', async () => {
        (await load()).init();
        window.innerHeight = 900;
        placeChapters({ 1: 100, 2: 800 });

        window.dispatchEvent(new Event('scroll'));

        expect(activeSidebar()).toEqual(['1']);
        // All menu chapter links are cleared (the menu one is intentionally not re-activated).
        expect(document.querySelectorAll('[data-chapter-button-menu].active')).toHaveLength(0);
    });

    it('moves the highlight as the next chapter scrolls into the top third', async () => {
        (await load()).init();
        window.innerHeight = 900;
        placeChapters({ 1: 100, 2: 800 });
        window.dispatchEvent(new Event('scroll'));

        placeChapters({ 1: -400, 2: 250 });
        window.dispatchEvent(new Event('scroll'));

        expect(activeSidebar()).toEqual(['2']);
    });

    it('leaves the current highlight when no chapter is in the top third', async () => {
        (await load()).init();
        window.innerHeight = 900;
        placeChapters({ 1: -50, 2: 600 });
        window.dispatchEvent(new Event('scroll'));

        expect(activeSidebar()).toEqual(['0']);
    });

    it('closes the site menu when a chapter is picked from it', async () => {
        (await load()).init();
        click($('[data-chapter-button-menu="2"]'));

        const menu = $('[data-site-menu]');
        expect(menu.classList.contains('is-active')).toBe(false);
        expect($('[data-menu-backdrop]').classList.contains('is-active')).toBe(false);
        expect($('[data-menu-button]').classList.contains('is-active')).toBe(false);
    });

    it('is a no-op on pages without chapters', async () => {
        const chapterHighlight = await load('<main></main>');
        expect(() => chapterHighlight.init()).not.toThrow();
        expect(() => window.dispatchEvent(new Event('scroll'))).not.toThrow();
    });
});

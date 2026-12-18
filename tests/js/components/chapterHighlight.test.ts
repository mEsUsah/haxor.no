import { describe, it, expect, vi } from 'vitest';
import { importFresh, click, $, $$ } from '../helpers';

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

const load = (html = markup) => importFresh(() => import('../../../resources/js/components/chapterHighlight'), html);

// Puts each chapter's top at tops[chapter id] (far below the window if not given).
function placeChapters(tops: Record<string, number>): void {
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
        const top = tops[this.getAttribute('data-chapter-target') ?? ''] ?? 5000;
        return { x: 0, y: top, top, left: 0, right: 0, bottom: top, width: 0, height: 0, toJSON: () => ({}) };
    });
}

const activeSidebar = () => $$('[data-chapter-button].active').map((a) => a.dataset['chapterButton']);
const activeMenu = () => $$('[data-chapter-button-menu].active').map((a) => a.dataset['chapterButtonMenu']);

// Scroll events are handled on the next animation frame.
async function scroll(): Promise<void> {
    window.dispatchEvent(new Event('scroll'));
    await new Promise((r) => requestAnimationFrame(r));
}

// jsdom's window is 768px tall; the tests want 900.
function setWindowHeight(height: number): void {
    Object.defineProperty(window, 'innerHeight', { value: height, configurable: true, writable: true });
}

describe('chapterHighlight', () => {
    it('highlights the chapter in the top third of the viewport in the sidebar and the menu', async () => {
        (await load()).init();
        setWindowHeight(900);
        placeChapters({ 1: 100, 2: 800 });

        await scroll();

        expect(activeSidebar()).toEqual(['1']);
        expect(activeMenu()).toEqual(['1']);
    });

    it('moves the highlight as the next chapter scrolls into the top third', async () => {
        (await load()).init();
        setWindowHeight(900);
        placeChapters({ 1: 100, 2: 800 });
        await scroll();

        placeChapters({ 1: -400, 2: 250 });
        await scroll();

        expect(activeSidebar()).toEqual(['2']);
        expect(activeMenu()).toEqual(['2']);
    });

    it('keeps the chapter being read highlighted when its heading has scrolled out of view', async () => {
        (await load()).init();
        setWindowHeight(900);
        placeChapters({ 1: -50, 2: 600 });
        await scroll();

        expect(activeSidebar()).toEqual(['1']);
        expect(activeMenu()).toEqual(['1']);
    });

    it('catches up when scrolling skips past several chapters at once', async () => {
        (await load()).init();
        setWindowHeight(900);
        placeChapters({ 1: -3000, 2: -1500 });
        await scroll();

        expect(activeMenu()).toEqual(['2']);
    });

    it('highlights the intro again when scrolled back above the first chapter', async () => {
        (await load()).init();
        setWindowHeight(900);
        placeChapters({ 1: 100, 2: 800 });
        await scroll();

        placeChapters({ 1: 700, 2: 1400 });
        await scroll();

        expect(activeSidebar()).toEqual(['0']);
        expect(activeMenu()).toEqual(['0']);
    });

    it('highlights the current chapter on load, e.g. when opened at #ch_2', async () => {
        setWindowHeight(900);
        placeChapters({ 1: -800, 2: 0 });
        (await load()).init();

        expect(activeSidebar()).toEqual(['2']);
        expect(activeMenu()).toEqual(['2']);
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
        await expect(scroll()).resolves.not.toThrow();
    });
});

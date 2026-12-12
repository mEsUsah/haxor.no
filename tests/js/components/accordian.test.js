import { describe, it, expect, vi, beforeEach } from 'vitest';
import { importFresh, click } from '../helpers.js';

// Mirrors templates/components/parts/_course.twig (and the hamburger in partials/header.twig).
const markup = `
    <div class="courseList__item">
        <div class="courseList__item--expanded" data-target-accordian="1-0">Review one</div>
        <button class="courseList__item--accordianButton-wrapper" data-button-accordian="1-0">Review</button>
    </div>
    <div class="courseList__item">
        <div class="courseList__item--expanded" data-target-accordian="1-1">Review two</div>
        <button class="courseList__item--accordianButton-wrapper" data-button-accordian="1-1">Review</button>
    </div>
`;

const load = (html = markup) => importFresh('/resources/js/components/accordian.js', html);

describe('accordian', () => {
    beforeEach(() => {
        vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(240);
    });

    it('opens the matching target to its measured height and marks button + target active', async () => {
        (await load()).init();
        const button = document.querySelector('[data-button-accordian="1-0"]');
        const target = document.querySelector('[data-target-accordian="1-0"]');

        click(button);

        expect(target.getAttribute('style')).toBe('max-height:240px');
        expect(target.classList.contains('is-active')).toBe(true);
        expect(button.classList.contains('is-active')).toBe(true);
        // The other accordion is untouched.
        expect(document.querySelector('[data-target-accordian="1-1"]').classList.contains('is-active')).toBe(false);
    });

    it('closes an open target on second click', async () => {
        (await load()).init();
        const button = document.querySelector('[data-button-accordian="1-0"]');
        const target = document.querySelector('[data-target-accordian="1-0"]');

        click(button);
        click(button);

        expect(target.getAttribute('style')).toBe('max-height:0');
        expect(target.classList.contains('is-active')).toBe(false);
        expect(button.classList.contains('is-active')).toBe(false);
    });

    it('measures using a temporary clone that is removed again', async () => {
        (await load()).init();
        click(document.querySelector('[data-button-accordian="1-1"]'));

        expect(document.querySelectorAll('[data-target-accordian="1-1"]')).toHaveLength(1);
    });

    it('is a no-op without accordion markup', async () => {
        const accordian = await load('<p>nothing here</p>');
        expect(() => accordian.init()).not.toThrow();
    });
});

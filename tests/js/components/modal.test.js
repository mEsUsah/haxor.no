import { describe, it, expect } from 'vitest';
import { importFresh, click } from '../helpers.js';

// Mirrors templates/components/parts/_certificate.twig and the shadow in layout/default.twig.
const markup = `
    <div class="certList__item-modal-button" data-open-modal="0-0">Read description</div>
    <div class="certList__item-modal-wrapper" data-target-modal="0-0">
        <div class="certList__item-modal-wrapper-close" data-close-modal="0-0"></div>
    </div>
    <div class="certList__item-modal-button" data-open-modal="0-1">Read description</div>
    <div class="certList__item-modal-wrapper" data-target-modal="0-1">
        <div class="certList__item-modal-wrapper-close" data-close-modal="0-1"></div>
    </div>
    <div data-modal-shadow class="modal__shadow"></div>
`;

const load = (html = markup) => importFresh('/resources/js/components/modal.js', html);
const $ = (s) => document.querySelector(s);

describe('modal', () => {
    it('opens the targeted modal and the shadow', async () => {
        (await load()).init();
        click($('[data-open-modal="0-1"]'));

        expect($('[data-target-modal="0-1"]').classList.contains('active')).toBe(true);
        expect($('[data-target-modal="0-0"]').classList.contains('active')).toBe(false);
        expect($('[data-modal-shadow]').classList.contains('active')).toBe(true);
    });

    it('opening twice does not toggle it closed', async () => {
        (await load()).init();
        click($('[data-open-modal="0-0"]'));
        click($('[data-open-modal="0-0"]'));

        expect($('[data-target-modal="0-0"]').classList.contains('active')).toBe(true);
        expect($('[data-modal-shadow]').classList.contains('active')).toBe(true);
    });

    it('closes via its close button', async () => {
        (await load()).init();
        click($('[data-open-modal="0-0"]'));
        click($('[data-close-modal="0-0"]'));

        expect($('[data-target-modal="0-0"]').classList.contains('active')).toBe(false);
        expect($('[data-modal-shadow]').classList.contains('active')).toBe(false);
    });

    it('clicking the shadow closes every open modal', async () => {
        (await load()).init();
        $('[data-target-modal="0-0"]').classList.add('active');
        click($('[data-open-modal="0-1"]'));
        click($('[data-modal-shadow]'));

        expect(document.querySelectorAll('[data-target-modal].active')).toHaveLength(0);
        expect($('[data-modal-shadow]').classList.contains('active')).toBe(false);
    });

    it('is a no-op without modal markup', async () => {
        const modal = await load('<main></main>');
        expect(() => modal.init()).not.toThrow();
    });

    it('works with only the shadow present (every page has it)', async () => {
        const modal = await load('<div data-modal-shadow class="modal__shadow active"></div>');
        modal.init();
        click($('[data-modal-shadow]'));
        expect($('[data-modal-shadow]').classList.contains('active')).toBe(false);
    });
});

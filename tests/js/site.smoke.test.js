import { describe, it, expect, vi } from 'vitest';
import axios from 'axios';

vi.mock('axios', () => ({ default: { get: vi.fn(() => new Promise(() => {})) } }));
vi.mock('siema', () => ({ default: vi.fn() }));
vi.mock('chart.js', () => {
    const Chart = vi.fn();
    Chart.register = vi.fn();
    return new Proxy({ Chart }, { get: (t, k) => (k in t ? t[k] : {}), has: () => true });
});

// Bare page from templates/layout/default.twig + partials/header.twig, with no components.
const layout = `
    <header data-header class="active">
        <button class="hamburger" type="button" data-menu-button data-button-accordian="hamburger-menu"></button>
        <div class="menu__wrapper" data-target-accordian="hamburger-menu"></div>
    </header>
    <main></main>
    <div data-modal-shadow class="modal__shadow"></div>
`;

describe('site.js (real components)', () => {
    it('boots on a plain page without errors or requests', async () => {
        document.body.setAttribute('data-site-language', 'en');
        document.body.innerHTML = layout;
        vi.resetModules();

        await expect(import('../../resources/js/site.js')).resolves.toBeDefined();

        expect(axios.get).not.toHaveBeenCalled();
        // The header's hamburger is wired up through both menu.js and accordian.js.
        const button = document.querySelector('[data-menu-button]');
        button.click();
        expect(button.classList.contains('is-active')).toBe(true);
        expect(document.querySelector('.menu__wrapper').classList.contains('is-active')).toBe(true);
        expect(() => window.dispatchEvent(new Event('scroll'))).not.toThrow();
    });
});

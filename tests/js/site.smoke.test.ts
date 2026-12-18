import { describe, it, expect, vi } from 'vitest';
import { $ } from './helpers';

const { get } = vi.hoisted(() => ({ get: vi.fn(() => new Promise(() => {})) }));

vi.mock('axios', () => ({ default: { get } }));
vi.mock('siema', () => ({ default: vi.fn() }));
// Chart plus a stand-in for every chart.js component that chart.ts registers.
vi.mock('chart.js', () => {
    const Chart = Object.assign(vi.fn(), { register: vi.fn() });
    return new Proxy({ Chart }, { get: (target, key) => (key === 'Chart' ? target.Chart : {}), has: () => true });
});

// Bare page from templates/layout/default.twig + partials/header.twig, with no components.
const layout = `
    <header data-header class="active">
        <button type="button" data-menu-button aria-expanded="false"></button>
        <div data-menu-backdrop></div>
        <aside data-site-menu></aside>
    </header>
    <main></main>
    <div data-modal-shadow class="modal__shadow"></div>
`;

describe('site.ts (real components)', () => {
    it('boots on a plain page without errors or requests', async () => {
        document.body.setAttribute('data-site-language', 'en');
        document.body.innerHTML = layout;
        vi.resetModules();

        await expect(import('../../resources/js/site')).resolves.toBeDefined();

        expect(get).not.toHaveBeenCalled();
        // The header's menu button opens the menu (menu.ts).
        const button = $('[data-menu-button]');
        button.click();
        expect(button.classList.contains('is-active')).toBe(true);
        expect($('[data-site-menu]').classList.contains('is-active')).toBe(true);
        expect(() => window.dispatchEvent(new Event('scroll'))).not.toThrow();
    });
});

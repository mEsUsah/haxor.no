import { describe, it, expect, vi, beforeEach } from 'vitest';
import type { SiemaOptions } from 'siema';
import { importFresh, click, $, $$ } from '../helpers';

// Stand-in for Siema that reproduces the DOM it builds with `loop: true`: all slides wrapped in a
// single inner element, plus a clone of the last slide before and the first slide after.
const { instances, FakeSiema } = vi.hoisted(() => {
    const instances: FakeSiema[] = [];
    class FakeSiema {
        options: SiemaOptions;
        currentSlide: number;
        slides: Element[];
        goTo = vi.fn((index: number) => {
            const count = this.slides.length;
            this.currentSlide = ((index % count) + count) % count;
            this.options.onChange?.();
        });
        next = vi.fn(() => this.goTo(this.currentSlide + 1));
        prev = vi.fn(() => this.goTo(this.currentSlide - 1));

        constructor(options: SiemaOptions) {
            this.options = options;
            this.currentSlide = options.startIndex ?? 0;

            const root = options.selector;
            if (!(root instanceof HTMLElement)) throw new Error('FakeSiema needs an element as selector');
            this.slides = [...root.children];
            const inner = document.createElement('div');
            const [firstSlide, lastSlide] = [this.slides[0], this.slides.at(-1)];
            if (lastSlide) inner.appendChild(lastSlide.cloneNode(true));
            this.slides.forEach((s) => inner.appendChild(s));
            if (firstSlide) inner.appendChild(firstSlide.cloneNode(true));
            root.innerHTML = '';
            root.appendChild(inner);
            options.onInit?.();
            instances.push(this);
        }
    }
    return { instances, FakeSiema };
});

vi.mock('siema', () => ({ default: FakeSiema }));

// Mirrors templates/components/contentBlocks/imageSlider.twig
const slider = (slides: number, { portrait = false, controls = true } = {}) => `
    <div class="content-width content-width--medium">
        <div data-siema>
            <div data-siema-track>${Array.from({ length: slides }, (_, i) => `
                <div class="siema__content">
                    <figure class="siema__figure ${portrait ? 'siema__figure--portrait' : 'siema__figure--landscape'}">
                        <picture><img ${portrait ? 'data-siema-portrait' : ''} src="/img/${i}.webp" alt="" ${portrait ? 'width="1248"' : ''}></picture>
                    </figure>
                </div>`).join('')}
            </div>
            ${controls ? `
            <div class="siema__arrow siema__arrow-right" data-siema-right></div>
            <div class="siema__arrow siema__arrow-left" data-siema-left></div>
            <div class="siema__dots--wrapper" data-siema-dots></div>` : ''}
        </div>
    </div>`;

const load = (html: string) => importFresh(() => import('../../../resources/js/components/siema'), html);
const dots = (root: ParentNode = document) => $$('[data-siema-dot]', root);
const activeDots = (root: ParentNode = document) => dots(root).filter((d) => d.classList.contains('is-active')).map((d) => d.dataset['siemaDot']);
const instance = (n: number) => {
    const siema = instances[n];
    if (!siema) throw new Error(`no Siema ${n}`);
    return siema;
};

describe('siema', () => {
    beforeEach(() => {
        instances.length = 0;
    });

    it('creates a looping, draggable slider on each wrapper', async () => {
        (await load(slider(3) + slider(2))).init();

        expect(instances).toHaveLength(2);
        const [first, second] = $$('[data-siema]');
        expect(instance(0).options).toMatchObject({
            selector: first?.querySelector('[data-siema-track]'),
            perPage: 1, startIndex: 0, loop: true, draggable: true, duration: 200,
        });
        expect(instance(1).options.selector).toBe(second?.querySelector('[data-siema-track]'));
    });

    it('renders one dot per real slide (ignoring loop clones), first one active', async () => {
        (await load(slider(4))).init();

        expect(dots().map((d) => d.dataset['siemaDot'])).toEqual(['0', '1', '2', '3']);
        expect(dots().every((d) => d.classList.contains('rounded-full'))).toBe(true);
        expect(activeDots()).toEqual(['0']);
    });

    it('does not render dots for a single slide', async () => {
        (await load(slider(1))).init();
        expect(dots()).toHaveLength(0);
    });

    it('arrows move the slider and update the active dot', async () => {
        (await load(slider(3))).init();
        const siema = instance(0);

        click($('[data-siema-right]'));
        expect(siema.next).toHaveBeenCalledTimes(1);
        expect(activeDots()).toEqual(['1']);

        click($('[data-siema-left]'));
        click($('[data-siema-left]'));
        expect(siema.prev).toHaveBeenCalledTimes(2);
        expect(activeDots()).toEqual(['2']);
    });

    it('clicking a dot jumps to that slide', async () => {
        (await load(slider(3))).init();

        click($('[data-siema-dot="2"]'));

        expect(instance(0).goTo).toHaveBeenCalledWith(2);
        expect(activeDots()).toEqual(['2']);
    });

    it('keeps dots of separate sliders independent', async () => {
        (await load(slider(3) + slider(3))).init();
        const [first, second] = $$('[data-siema]');
        if (!first || !second) throw new Error('expected two sliders');

        click($('[data-siema-dot="1"]', second));

        expect(activeDots(first)).toEqual(['0']);
        expect(activeDots(second)).toEqual(['1']);
    });

    it('works without arrow/dot controls', async () => {
        const siema = await load(slider(3, { controls: false }));
        expect(() => siema.init()).not.toThrow();
        expect(dots()).toHaveLength(0);
    });

    it('sizes portrait images to the 1248x700 landscape ratio, and again on resize', async () => {
        const siema = await load(slider(2, { portrait: true }));
        // Grab the real image before Siema adds its loop clones (which aren't resized).
        const image = $('[data-siema-portrait]', HTMLImageElement);
        siema.init();

        expect(image.style.height).toBe('700px');
        expect(image.style.width).toBe('auto');

        image.setAttribute('width', '624');
        window.dispatchEvent(new Event('resize'));
        expect(image.style.height).toBe('350px');
    });

    it('is a no-op without sliders', async () => {
        const siema = await load('<main></main>');
        expect(() => siema.init()).not.toThrow();
        expect(instances).toHaveLength(0);
    });
});

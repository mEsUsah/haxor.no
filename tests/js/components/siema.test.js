import { describe, it, expect, vi, beforeEach } from 'vitest';
import { importFresh, click } from '../helpers.js';

// Stand-in for Siema that reproduces the DOM it builds with `loop: true`: all slides wrapped in a
// single inner element, plus a clone of the last slide before and the first slide after.
const { instances, FakeSiema } = vi.hoisted(() => {
    const instances = [];
    class FakeSiema {
        constructor(options) {
            this.options = options;
            this.currentSlide = options.startIndex;
            this.next = vi.fn(() => this.goTo(this.currentSlide + 1));
            this.prev = vi.fn(() => this.goTo(this.currentSlide - 1));
            this.goTo = vi.fn((index) => {
                const count = this.slides.length;
                this.currentSlide = ((index % count) + count) % count;
                this.options.onChange();
            });

            const root = options.selector;
            this.slides = [...root.children];
            const inner = document.createElement('div');
            if (this.slides.length) inner.appendChild(this.slides[this.slides.length - 1].cloneNode(true));
            this.slides.forEach((s) => inner.appendChild(s));
            if (this.slides.length) inner.appendChild(this.slides[0].cloneNode(true));
            root.innerHTML = '';
            root.appendChild(inner);
            options.onInit();
            instances.push(this);
        }
    }
    return { instances, FakeSiema };
});

vi.mock('siema', () => ({ default: FakeSiema }));

// Mirrors templates/components/contentBlocks/imageSlider.twig
const slider = (slides, { portrait = false, controls = true } = {}) => `
    <div class="content-width content-width--medium">
        <div class="siema__wrapper">
            <div class="siema">${Array.from({ length: slides }, (_, i) => `
                <div class="siema__content">
                    <figure class="siema__figure ${portrait ? 'siema__figure--portrait' : 'siema__figure--landscape'}">
                        <picture><img class="siema__image ${portrait ? 'siema__image--portrait' : ''}" src="/img/${i}.webp" alt="" ${portrait ? 'width="1248"' : ''}></picture>
                    </figure>
                </div>`).join('')}
            </div>
            ${controls ? `
            <div class="siema__arrow siema__arrow-right" data-siema-right></div>
            <div class="siema__arrow siema__arrow-left" data-siema-left></div>
            <div class="siema__dots--wrapper" data-siema-dots></div>` : ''}
        </div>
    </div>`;

const load = (html) => importFresh('/resources/js/components/siema.js', html);
const dots = (root = document) => [...root.querySelectorAll('[data-siema-dot]')];
const activeDots = (root = document) => dots(root).filter((d) => d.classList.contains('siema__dot--active')).map((d) => d.dataset.siemaDot);

describe('siema', () => {
    beforeEach(() => {
        instances.length = 0;
    });

    it('creates a looping, draggable slider on each wrapper', async () => {
        (await load(slider(3) + slider(2))).init();

        expect(instances).toHaveLength(2);
        const wrappers = document.querySelectorAll('.siema__wrapper');
        expect(instances[0].options).toMatchObject({
            selector: wrappers[0].querySelector('.siema'),
            perPage: 1, startIndex: 0, loop: true, draggable: true, duration: 200,
        });
        expect(instances[1].options.selector).toBe(wrappers[1].querySelector('.siema'));
    });

    it('renders one dot per real slide (ignoring loop clones), first one active', async () => {
        (await load(slider(4))).init();

        expect(dots().map((d) => d.dataset.siemaDot)).toEqual(['0', '1', '2', '3']);
        expect(dots().every((d) => d.classList.contains('siema__dot'))).toBe(true);
        expect(activeDots()).toEqual(['0']);
    });

    it('does not render dots for a single slide', async () => {
        (await load(slider(1))).init();
        expect(dots()).toHaveLength(0);
    });

    it('arrows move the slider and update the active dot', async () => {
        (await load(slider(3))).init();
        const siema = instances[0];

        click(document.querySelector('[data-siema-right]'));
        expect(siema.next).toHaveBeenCalledTimes(1);
        expect(activeDots()).toEqual(['1']);

        click(document.querySelector('[data-siema-left]'));
        click(document.querySelector('[data-siema-left]'));
        expect(siema.prev).toHaveBeenCalledTimes(2);
        expect(activeDots()).toEqual(['2']);
    });

    it('clicking a dot jumps to that slide', async () => {
        (await load(slider(3))).init();

        click(dots()[2]);

        expect(instances[0].goTo).toHaveBeenCalledWith(2);
        expect(activeDots()).toEqual(['2']);
    });

    it('keeps dots of separate sliders independent', async () => {
        (await load(slider(3) + slider(3))).init();
        const [first, second] = document.querySelectorAll('.siema__wrapper');

        click(dots(second)[1]);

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
        const image = document.querySelector('.siema__image--portrait');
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

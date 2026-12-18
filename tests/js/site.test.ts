import { describe, it, expect, vi } from 'vitest';

const components = ['accordian', 'chapterHighlight', 'chart', 'lessonTasks', 'menu', 'theme', 'thmList', 'modal', 'siema', 'frontpageFilters'];

const { calls } = vi.hoisted(() => {
    const calls: string[] = [];
    return { calls };
});

vi.mock('../../resources/js/components/accordian', () => ({ default: { init: () => calls.push('accordian') } }));
vi.mock('../../resources/js/components/chapterHighlight', () => ({ default: { init: () => calls.push('chapterHighlight') } }));
vi.mock('../../resources/js/components/chart', () => ({ default: { init: () => calls.push('chart') } }));
vi.mock('../../resources/js/components/lessonTasks', () => ({ default: { init: () => calls.push('lessonTasks') } }));
vi.mock('../../resources/js/components/menu', () => ({ default: { init: () => calls.push('menu') } }));
vi.mock('../../resources/js/components/theme', () => ({ default: { init: () => calls.push('theme') } }));
vi.mock('../../resources/js/components/thmList', () => ({ default: { init: () => calls.push('thmList') } }));
vi.mock('../../resources/js/components/modal', () => ({ default: { init: () => calls.push('modal') } }));
vi.mock('../../resources/js/components/siema', () => ({ default: { init: () => calls.push('siema') } }));
vi.mock('../../resources/js/components/frontpageFilters', () => ({ default: { init: () => calls.push('frontpageFilters') } }));

describe('site.ts', () => {
    it('initialises every component exactly once, in order', async () => {
        await import('../../resources/js/site');
        expect(calls).toEqual(components);
    });
});

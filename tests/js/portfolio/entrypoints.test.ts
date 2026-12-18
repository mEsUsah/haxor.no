import { describe, it, expect, vi, afterEach } from 'vitest';
import { flushPromises, importModuleFresh, $, find } from '../helpers';

// The portfolio entry points mount their app as a side effect of being imported.
async function importEntry(load: () => Promise<unknown>, html: string): Promise<void> {
    await importModuleFresh(load, html);
    await flushPromises();
}

const qCodes = () => import('../../../resources/js/portfolio/qCodes/index');
const phoneticAlphabet = () => import('../../../resources/js/portfolio/phonenticAlphabet/index');

describe('portfolio entry points', () => {
    afterEach(() => vi.unstubAllGlobals());

    it('qCodes/index.ts mounts the quiz on [data-qcodes-vue]', async () => {
        // templates/components/portfolio/q-codes.twig
        await importEntry(qCodes, '<div data-qcodes-vue></div>');

        const root = $('[data-qcodes-vue]');
        expect(root.querySelector('.qcode-quiz')).not.toBeNull();
        expect(root.querySelectorAll('.answer-btn')).toHaveLength(4);
    });

    it('qCodes/index.ts does nothing without its mountpoint', async () => {
        await importEntry(qCodes, '<main></main>');
        expect(find('.qcode-quiz')).toBeNull();
    });

    it('phonenticAlphabet/index.ts mounts the quiz on [data-phonetic-alphabet-vue]', async () => {
        vi.stubGlobal('SpeechRecognition', class { start() {} abort() {} });
        // templates/components/portfolio/phonetic-alphabet.twig
        await importEntry(phoneticAlphabet, '<div data-phonetic-alphabet-vue></div>');

        const root = $('[data-phonetic-alphabet-vue]');
        expect(root.querySelector('.phonetic-checker .btn-start')).not.toBeNull();
        expect($('.letter', root).textContent).toMatch(/^[A-Z]$/);
    });

    it('phonenticAlphabet/index.ts does nothing without its mountpoint', async () => {
        await importEntry(phoneticAlphabet, '<main></main>');
        expect(find('.phonetic-checker')).toBeNull();
    });
});

import { describe, it, expect, vi, afterEach } from 'vitest';
import { flushPromises } from '../helpers.js';

// The portfolio entry points mount their app as a side effect of being imported.
async function importEntry(path, html) {
    document.body.innerHTML = html;
    vi.resetModules();
    await import(path);
    await flushPromises();
}

describe('portfolio entry points', () => {
    afterEach(() => vi.unstubAllGlobals());

    it('qCodes/index.js mounts the quiz on [data-qcodes-vue]', async () => {
        // templates/components/portfolio/q-codes.twig
        await importEntry('/resources/js/portfolio/qCodes/index.js', '<div data-qcodes-vue></div>');

        const root = document.querySelector('[data-qcodes-vue]');
        expect(root.querySelector('.qcode-quiz')).not.toBeNull();
        expect(root.querySelectorAll('.answer-btn')).toHaveLength(4);
    });

    it('qCodes/index.js does nothing without its mountpoint', async () => {
        await importEntry('/resources/js/portfolio/qCodes/index.js', '<main></main>');
        expect(document.querySelector('.qcode-quiz')).toBeNull();
    });

    it('phonenticAlphabet/index.js mounts the quiz on [data-phonetic-alphabet-vue]', async () => {
        vi.stubGlobal('SpeechRecognition', class { start() {} abort() {} });
        // templates/components/portfolio/phonetic-alphabet.twig
        await importEntry('/resources/js/portfolio/phonenticAlphabet/index.js', '<div data-phonetic-alphabet-vue></div>');

        const root = document.querySelector('[data-phonetic-alphabet-vue]');
        expect(root.querySelector('.phonetic-checker .btn-start')).not.toBeNull();
        expect(root.querySelector('.letter').textContent).toMatch(/^[A-Z]$/);
    });

    it('phonenticAlphabet/index.js does nothing without its mountpoint', async () => {
        await importEntry('/resources/js/portfolio/phonenticAlphabet/index.js', '<main></main>');
        expect(document.querySelector('.phonetic-checker')).toBeNull();
    });
});

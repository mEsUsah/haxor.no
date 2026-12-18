import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { mount } from '@vue/test-utils';
import PhoneticAlphabet from '../../../resources/js/portfolio/phonenticAlphabet/PhoneticAlphabet.vue';
import { defined } from '../helpers';

// The parts of the recogniser's events that the component reads.
interface FakeResultEvent {
    results: { transcript: string; confidence: number }[][];
}
interface FakeErrorEvent {
    error: string;
}

// Minimal Web Speech API stand-in; tests drive it through the handlers the component assigns.
class FakeRecognition {
    static instances: FakeRecognition[] = [];
    start = vi.fn<() => void>();
    abort = vi.fn<() => void>();
    onresult: ((event: FakeResultEvent) => void) | null = null;
    onerror: ((event: FakeErrorEvent) => void) | null = null;
    onend: (() => void) | null = null;
    constructor() {
        FakeRecognition.instances.push(this);
    }
    say(text: string): void {
        this.result({ results: [[{ transcript: text, confidence: 0.9 }]] });
        this.end();
    }
    result(event: FakeResultEvent): void {
        defined(this.onresult, 'onresult')(event);
    }
    error(event: FakeErrorEvent): void {
        defined(this.onerror, 'onerror')(event);
    }
    end(): void {
        defined(this.onend, 'onend')();
    }
}

const recognition = () => defined(FakeRecognition.instances.at(-1), 'recognizer');

// Fixed Math.random() keeps the shuffled series in source order: A, B, C ... then 0, 1, 2 ...
async function mountApp({ ordered = true } = {}) {
    if (ordered) vi.spyOn(Math, 'random').mockReturnValue(0.5);
    const w = mount(PhoneticAlphabet);
    await w.vm.$nextTick();
    return w;
}

type App = Awaited<ReturnType<typeof mountApp>>;

const letter = (w: App) => w.get('.letter').text();
const word = (w: App) => w.get('.word').text();
const scores = (w: App) => w.findAll('[data-score]').map((s) => s.text());
const checkboxes = (w: App) => w.findAll('.mode-switch input');

async function speak(w: App, text: string): Promise<void> {
    await w.get('.btn-start').trigger('click');
    recognition().say(text);
    await w.vm.$nextTick();
}

async function nextWord(w: App): Promise<void> {
    await w.get('.btn-next').trigger('click');
}

async function setMode(w: App, index: number, checked: boolean): Promise<void> {
    await defined(checkboxes(w)[index], `mode ${index}`).setValue(checked);
}

describe('PhoneticAlphabet', () => {
    beforeEach(() => {
        FakeRecognition.instances = [];
        vi.spyOn(console, 'error').mockImplementation(() => {});
    });
    afterEach(() => {
        vi.unstubAllGlobals();
        vi.restoreAllMocks();
    });

    describe('unsupported browser', () => {
        it('shows an error instead of the quiz when the Web Speech API is missing', async () => {
            expect('SpeechRecognition' in window).toBe(false);
            expect('webkitSpeechRecognition' in window).toBe(false);
            const w = await mountApp();

            expect(w.get('.error-message').text()).toContain('does not support the Web Speech API');
            expect(w.find('.btn-start').exists()).toBe(false);
            expect(w.find('.word-display').exists()).toBe(false);
        });

        it('unmounts cleanly without a recognizer', async () => {
            const w = await mountApp();
            expect(() => w.unmount()).not.toThrow();
        });
    });

    describe.each([
        ['SpeechRecognition'],
        ['webkitSpeechRecognition'],
    ])('with window.%s', (globalName) => {
        beforeEach(() => vi.stubGlobal(globalName, FakeRecognition));

        it('configures a single-shot English recognizer', async () => {
            await mountApp();

            expect(FakeRecognition.instances).toHaveLength(1);
            expect(recognition()).toMatchObject({ continuous: false, interimResults: false, lang: 'en-US' });
        });

        it('shows the first letter with its word hidden', async () => {
            const w = await mountApp();

            expect(w.find('.error-message').exists()).toBe(false);
            expect(letter(w)).toBe('A');
            expect(word(w)).toBe('?????');
            expect(scores(w)).toEqual(['0 / 0', 'Streak: 0']);
            expect(w.get('.btn-start').text()).toContain('Start Speaking');
        });
    });

    describe('quiz', () => {
        beforeEach(() => vi.stubGlobal('webkitSpeechRecognition', FakeRecognition));

        it('starts listening and disables the button until recognition ends', async () => {
            const w = await mountApp();
            await w.get('.btn-start').trigger('click');

            expect(recognition().start).toHaveBeenCalledTimes(1);
            expect(w.get('.btn-start').text()).toContain('Listening...');
            expect(w.get('.btn-start').attributes('disabled')).toBeDefined();

            recognition().end();
            await w.vm.$nextTick();
            expect(w.get('.btn-start').text()).toContain('Start Speaking');
            expect(w.get('.btn-start').attributes('disabled')).toBeUndefined();
        });

        it('does not start a second recognition while listening', async () => {
            const w = await mountApp();
            w.vm.startListening();
            w.vm.startListening();
            expect(recognition().start).toHaveBeenCalledTimes(1);
        });

        it('recovers if the recognizer fails to start', async () => {
            const w = await mountApp();
            const error = new Error('InvalidStateError');
            recognition().start.mockImplementation(() => { throw error; });

            await w.get('.btn-start').trigger('click');

            expect(console.error).toHaveBeenCalledWith('Recognition start error:', error);
            expect(w.get('.btn-start').text()).toContain('Start Speaking');
        });

        it('a correct word scores and reveals the answer', async () => {
            const w = await mountApp();
            await speak(w, '  Alpha ');

            expect(scores(w)).toEqual(['1 / 1', 'Streak: 1']);
            expect(word(w)).toBe('Alpha');
            expect(w.get('.feedback .success').text()).toBe('✅ Correct! You said: "alpha"');
            expect(w.find('.btn-start').exists()).toBe(false);
            expect(w.find('.btn-next').exists()).toBe(true);
        });

        it('accepts the word inside a longer phrase', async () => {
            const w = await mountApp();
            await speak(w, 'I think it is alpha');
            expect(w.find('.feedback .success').exists()).toBe(true);
        });

        it('a wrong word counts the attempt, resets the streak and reveals the answer', async () => {
            const w = await mountApp();
            await speak(w, 'alpha');
            await nextWord(w);
            await speak(w, 'banana');

            expect(scores(w)).toEqual(['1 / 2', 'Streak: 0']);
            expect(word(w)).toBe('Bravo');
            expect(w.get('.feedback .error').text()).toContain('❌ Incorrect. You said: "banana"');
        });

        it('"Next Word" advances through the alphabet and hides the answer again', async () => {
            const w = await mountApp();
            await speak(w, 'alpha');
            await nextWord(w);

            expect(letter(w)).toBe('B');
            expect(word(w)).toBe('?????');
            expect(w.find('.feedback').exists()).toBe(false);
            expect(scores(w)).toEqual(['1 / 1', 'Streak: 1']);
        });

        it('builds a streak over consecutive correct words', async () => {
            const w = await mountApp();
            for (const spoken of ['alpha', 'bravo', 'charlie']) {
                await speak(w, spoken);
                await nextWord(w);
            }
            expect(scores(w)).toEqual(['3 / 3', 'Streak: 3']);
            expect(letter(w)).toBe('D');
        });

        it('starts a new round after the last letter', async () => {
            const w = await mountApp();
            const seen = [letter(w)];
            for (let i = 0; i < 26; i++) {
                await speak(w, 'x');
                await nextWord(w);
                seen.push(letter(w));
            }
            expect(seen.slice(0, 26).join('')).toBe('ABCDEFGHIJKLMNOPQRSTUVWXYZ');
            expect(seen[26]).toBe('A');
        });

        it('shows every letter once per round with real shuffling', async () => {
            const w = await mountApp({ ordered: false });
            const seen: string[] = [];
            for (let i = 0; i < 26; i++) {
                seen.push(letter(w));
                await w.vm.showNewWord();
                await w.vm.$nextTick();
            }
            expect(new Set(seen).size).toBe(26);
        });

        it('records recognizer errors without breaking the quiz', async () => {
            const w = await mountApp();
            await w.get('.btn-start').trigger('click');

            recognition().error({ error: 'no-speech' });
            expect(w.vm.statusMessage).toBe('No speech detected. Please try again.');
            recognition().error({ error: 'not-allowed' });
            expect(w.vm.statusMessage).toBe('Microphone access denied. Please allow microphone access.');
            recognition().error({ error: 'network' });
            expect(w.vm.statusMessage).toBe('Error: network. Please try again.');
            expect(console.error).toHaveBeenCalledWith('Speech recognition error:', 'network');

            recognition().end();
            await w.vm.$nextTick();
            expect(scores(w)).toEqual(['0 / 0', 'Streak: 0']);
            expect(w.get('.btn-start').attributes('disabled')).toBeUndefined();
        });

        it('aborts recognition when unmounted', async () => {
            const w = await mountApp();
            w.unmount();
            expect(recognition().abort).toHaveBeenCalledTimes(1);
        });
    });

    describe('letters / numbers modes', () => {
        beforeEach(() => vi.stubGlobal('webkitSpeechRecognition', FakeRecognition));

        it('defaults to letters only', async () => {
            const w = await mountApp();
            expect(checkboxes(w).map((c) => c.element instanceof HTMLInputElement && c.element.checked)).toEqual([true, false]);
        });

        it('numbers-only mode asks digits', async () => {
            const w = await mountApp();
            await setMode(w, 1, true);
            await setMode(w, 0, false);

            expect(letter(w)).toBe('0');
            await speak(w, 'zero');
            expect(word(w)).toBe('Zero');
            expect(w.find('.feedback .success').exists()).toBe(true);
        });

        it('enabling numbers adds them after the letters and restarts the round', async () => {
            const w = await mountApp();
            await speak(w, 'alpha');
            await setMode(w, 1, true);

            expect(scores(w)).toEqual(['0 / 0', 'Streak: 0']);
            expect(letter(w)).toBe('A');
            expect(w.vm.currentCharacterSeries).toHaveLength(36);
            expect(w.vm.currentCharacterSeries.slice(-10)).toEqual(['0', '1', '2', '3', '4', '5', '6', '7', '8', '9']);
        });

        it.each([
            ['0', '0'],
            ['1', 'won'],
            ['2', 'too'],
            ['2', '2'],
            ['4', 'for'],
            ['8', 'ate'],
            ['9', 'nine'],
            ['9', 'niner'],
        ])('accepts the digit %s spoken as "%s"', async (digit, spoken) => {
            const w = await mountApp();
            await setMode(w, 1, true);
            await setMode(w, 0, false);
            while (letter(w) !== digit) {
                await w.get('.btn-start').trigger('click');
                recognition().say('skip');
                await w.vm.$nextTick();
                await nextWord(w);
            }

            await speak(w, spoken);
            expect(w.find('.feedback .success').exists()).toBe(true);
        });

        it('rejects a wrong digit', async () => {
            const w = await mountApp();
            await setMode(w, 1, true);
            await setMode(w, 0, false);

            await speak(w, 'seven');
            expect(w.find('.feedback .error').exists()).toBe(true);
        });

        it('does not accept digits for letters', async () => {
            const w = await mountApp();
            await speak(w, '1');
            expect(w.find('.feedback .error').exists()).toBe(true);
        });

        it('warns and disables speaking when both modes are off, keeping the score', async () => {
            const w = await mountApp();
            await speak(w, 'alpha');
            await nextWord(w);
            await setMode(w, 0, false);

            expect(w.get('.warning-message').text()).toContain('Please select at least one mode');
            expect(w.get('.btn-start').attributes('disabled')).toBeDefined();
            expect(scores(w)).toEqual(['1 / 1', 'Streak: 1']);
        });

        it('disables "Next Word" when both modes are off', async () => {
            const w = await mountApp();
            await speak(w, 'alpha');
            await setMode(w, 0, false);

            expect(w.get('.btn-next').attributes('disabled')).toBeDefined();
        });
    });
});

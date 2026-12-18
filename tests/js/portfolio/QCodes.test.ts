import { describe, it, expect, vi, afterEach } from 'vitest';
import { mount } from '@vue/test-utils';
import QCodes from '../../../resources/js/portfolio/qCodes/QCodes.vue';
import { defined } from '../helpers';

// With Math.random() fixed at 0.5 every `sort(() => Math.random() - 0.5)` comparator returns 0,
// so (stable) shuffles keep source order: the pool starts QRA, QRG, QRH, QRI, ... and the correct
// answer is always the last of the four buttons.
async function mountOrdered() {
    vi.spyOn(Math, 'random').mockReturnValue(0.5);
    return mountQuiz();
}

// mounted() picks the first question; wait for that render.
async function mountQuiz() {
    const w = mount(QCodes);
    await w.vm.$nextTick();
    return w;
}

type Quiz = Awaited<ReturnType<typeof mountQuiz>>;

const answers = (w: Quiz) => w.findAll('.answer-btn');
const answer = (w: Quiz, n: number) => defined(answers(w)[n], `answer ${n}`);
const button = (w: Quiz, selector: string, n: number) => defined(w.findAll(selector)[n], `${selector} ${n}`);
const current = (w: Quiz) => defined(w.vm.currentQuestion, 'current question');
const display = (w: Quiz) => w.get('.question-display').text();
const scores = (w: Quiz) => w.findAll('[data-score]').map((s) => s.text());
// Buttons are rendered in currentAnswers order; use it to locate the right/wrong option.
const correctIndex = (w: Quiz) => w.vm.currentAnswers.findIndex((a) => a.code === current(w).code);
const correctButton = (w: Quiz) => answer(w, correctIndex(w));
const wrongButton = (w: Quiz) => answer(w, (correctIndex(w) + 1) % 4);

async function answerCorrectly(w: Quiz): Promise<void> {
    await correctButton(w).trigger('click');
}
async function answerWrongly(w: Quiz): Promise<void> {
    await wrongButton(w).trigger('click');
}
async function next(w: Quiz): Promise<void> {
    await w.get('.btn-next').trigger('click');
}

describe('QCodes', () => {
    afterEach(() => vi.restoreAllMocks());

    describe('initial state', () => {
        it('starts in Code → Meaning mode with all codes and an empty score', async () => {
            const w = await mountOrdered();

            expect(scores(w)).toEqual(['0 / 0', 'Streak: 0']);
            expect(w.get('.mode-btn.active').text()).toBe('Code → Meaning');
            expect(w.get('.filter-btn.active').text()).toBe('All codes');
            expect(w.get('.question-label').text()).toBe('What does this Q-code mean?');
            expect(display(w)).toBe('QRA');
            expect(w.find('.feedback').exists()).toBe(false);
            expect(w.find('.btn-next').exists()).toBe(false);
        });

        it('offers four distinct options, each showing question and answer text, one of them correct', async () => {
            const w = await mountOrdered();
            const buttons = answers(w);

            expect(buttons).toHaveLength(4);
            expect(buttons.map((b) => b.findAll('.answer-line').length)).toEqual([2, 2, 2, 2]);
            expect(answer(w, 3).findAll('.answer-line').map((l) => l.text())).toEqual([
                'What is the call sign of your station?',
                'My call sign is...',
            ]);
            expect(new Set(buttons.map((b) => b.text())).size).toBe(4);
            expect(buttons.every((b) => b.attributes('disabled') === undefined)).toBe(true);
        });

        it('always includes the correct answer exactly once with real randomness', async () => {
            for (let i = 0; i < 20; i++) {
                const w = await mountQuiz();
                const codes = w.vm.currentAnswers.map((a) => a.code);
                expect(codes).toHaveLength(4);
                expect(new Set(codes).size).toBe(4);
                expect(codes.filter((c) => c === current(w).code)).toHaveLength(1);
                w.unmount();
            }
        });
    });

    describe('answering', () => {
        it('a correct answer scores, builds the streak and shows success feedback', async () => {
            const w = await mountOrdered();
            await answerCorrectly(w);

            expect(scores(w)).toEqual(['1 / 1', 'Streak: 1']);
            expect(w.get('.feedback').classes()).toContain('success');
            expect(w.get('.feedback__status').text()).toBe('✅ Correct!');
            expect(w.get('.feedback__ex-q').text()).toBe('QRA?');
            expect(w.get('.feedback__ex-a').text()).toBe('QRA LA1ABC');
            expect(w.get('.feedback__explanation').text()).toContain('official call sign');
            expect(w.find('.feedback__scale').exists()).toBe(false);
        });

        it('marks the correct option green and locks all options', async () => {
            const w = await mountOrdered();
            await answerCorrectly(w);

            const classes = answers(w).map((b) => b.classes().find((c) => c.startsWith('answer-btn--')));
            expect(classes).toEqual(['answer-btn--disabled', 'answer-btn--disabled', 'answer-btn--disabled', 'answer-btn--correct']);
            expect(answers(w).every((b) => b.attributes('disabled') !== undefined)).toBe(true);
        });

        it('a wrong answer counts the attempt, shows the right one and the error feedback', async () => {
            const w = await mountOrdered();
            await answer(w, 1).trigger('click');

            expect(scores(w)).toEqual(['0 / 1', 'Streak: 0']);
            expect(w.get('.feedback').classes()).toContain('error');
            expect(w.get('.feedback__status').text()).toBe('❌ Incorrect!');
            const classes = answers(w).map((b) => b.classes().find((c) => c.startsWith('answer-btn--')));
            expect(classes).toEqual(['answer-btn--disabled', 'answer-btn--wrong', 'answer-btn--disabled', 'answer-btn--correct']);
        });

        it('ignores further answers to the same question', async () => {
            const w = await mountOrdered();
            await answerCorrectly(w);
            w.vm.selectAnswer(defined(w.vm.currentAnswers[0]));
            await w.vm.$nextTick();

            expect(scores(w)).toEqual(['1 / 1', 'Streak: 1']);
        });

        it('streak grows with consecutive correct answers and resets on a miss', async () => {
            const w = await mountOrdered();
            for (let i = 0; i < 3; i++) {
                await answerCorrectly(w);
                await next(w);
            }
            expect(scores(w)).toEqual(['3 / 3', 'Streak: 3']);

            await answerWrongly(w);
            expect(scores(w)).toEqual(['3 / 4', 'Streak: 0']);
            await next(w);
            await answerCorrectly(w);
            expect(scores(w)).toEqual(['4 / 5', 'Streak: 1']);
        });

        it('shows the numbered scale for codes that have one', async () => {
            const w = await mountOrdered();
            for (let i = 0; i < 3; i++) {
                await answerCorrectly(w);
                await next(w);
            }
            expect(display(w)).toBe('QRI');
            await answerCorrectly(w);

            expect(w.findAll('.feedback__scale-item').map((s) => s.text())).toEqual(['1 = Good', '2 = Variable', '3 = Bad']);
        });
    });

    describe('question pool', () => {
        it('"Next" moves on and clears the feedback', async () => {
            const w = await mountOrdered();
            await answerCorrectly(w);
            await next(w);

            expect(display(w)).toBe('QRG');
            expect(w.find('.feedback').exists()).toBe(false);
            expect(w.find('.btn-next').exists()).toBe(false);
            expect(answers(w).every((b) => b.attributes('disabled') === undefined)).toBe(true);
        });

        it('asks every code once before repeating, then starts a new round', async () => {
            const w = await mountQuiz();
            const total = w.vm.qCodes.length;
            const seen: string[] = [];
            for (let i = 0; i < total; i++) {
                seen.push(display(w));
                await answer(w, 0).trigger('click');
                await next(w);
            }

            expect(total).toBe(36);
            expect(new Set(seen).size).toBe(total);
            // A fresh round has started.
            expect(w.vm.questionIndex).toBe(1);
            expect(w.vm.qCodes.map((q) => q.code)).toContain(display(w));
        });
    });

    describe('modes', () => {
        it('Meaning → Code shows the description and offers codes', async () => {
            const w = await mountOrdered();
            await button(w, '.mode-btn', 1).trigger('click');

            expect(w.get('.mode-btn.active').text()).toBe('Meaning → Code');
            expect(w.get('.question-label').text()).toBe('Which Q-code matches this description?');
            expect(w.get('.question-display').classes()).toContain('question-display--text');
            expect(w.findAll('.question-display__line').map((l) => l.text())).toEqual([
                'What is the call sign of your station?',
                'My call sign is...',
            ]);
            expect(answers(w).map((b) => b.text())).toEqual(['QRG', 'QRH', 'QRI', 'QRA']);
        });

        it('switching mode resets score and streak and restarts the pool', async () => {
            const w = await mountOrdered();
            await answerCorrectly(w);
            await next(w);
            await answerCorrectly(w);

            await button(w, '.mode-btn', 1).trigger('click');

            expect(scores(w)).toEqual(['0 / 0', 'Streak: 0']);
            expect(w.find('.feedback').exists()).toBe(false);
            expect(current(w).code).toBe('QRA');
        });

        it('choosing the current mode again changes nothing', async () => {
            const w = await mountOrdered();
            await answerCorrectly(w);
            await button(w, '.mode-btn', 0).trigger('click');

            expect(scores(w)).toEqual(['1 / 1', 'Streak: 1']);
            expect(w.find('.feedback').exists()).toBe(true);
        });

        it('answers in Meaning → Code mode are scored by code', async () => {
            const w = await mountOrdered();
            await button(w, '.mode-btn', 1).trigger('click');
            await answer(w, 3).trigger('click');

            expect(scores(w)).toEqual(['1 / 1', 'Streak: 1']);
            expect(answer(w, 3).classes()).toContain('answer-btn--correct');
        });
    });

    describe('filter', () => {
        it('"Most important codes" only asks important codes', async () => {
            const w = await mountQuiz();
            await button(w, '.filter-btn', 1).trigger('click');
            expect(w.get('.filter-btn.active').text()).toContain('Most important codes');

            const important = w.vm.qCodes.filter((q) => q.important).map((q) => q.code);
            expect(important).toHaveLength(17);
            const seen: string[] = [];
            for (let i = 0; i < important.length; i++) {
                seen.push(display(w));
                await answer(w, 0).trigger('click');
                await next(w);
            }
            expect(seen.sort()).toEqual([...important].sort());
        });

        it('switching filter picks a new question but keeps the score', async () => {
            const w = await mountOrdered();
            await answerCorrectly(w);
            await button(w, '.filter-btn', 1).trigger('click');

            expect(display(w)).toBe('QRG'); // first important code in source order
            expect(w.find('.feedback').exists()).toBe(false);
            expect(scores(w)).toEqual(['1 / 1', 'Streak: 1']);

            await button(w, '.filter-btn', 0).trigger('click');
            expect(display(w)).toBe('QRA');
        });
    });

    describe('reference modal', () => {
        it('lists every code, marking the important ones', async () => {
            const w = await mountOrdered();
            expect(w.find('.modal').exists()).toBe(false);

            await w.get('.btn-reference').trigger('click');

            expect(w.findAll('.modal__entry')).toHaveLength(36);
            expect(w.findAll('.modal__important')).toHaveLength(17);
            const qrk = defined(w.findAll('.modal__entry').find((e) => e.get('.modal__code').text() === 'QRK'), 'QRK');
            expect(qrk.findAll('.modal__scale-item')).toHaveLength(5);
            expect(w.findAll('.modal__references-list a').every((a) => a.attributes('rel') === 'noopener')).toBe(true);
        });

        it('closes with the ✕ button', async () => {
            const w = await mountOrdered();
            await w.get('.btn-reference').trigger('click');
            await w.get('.modal__close').trigger('click');
            expect(w.find('.modal-overlay').exists()).toBe(false);
        });

        it('closes when clicking the overlay, but not when clicking inside the modal', async () => {
            const w = await mountOrdered();
            await w.get('.btn-reference').trigger('click');

            await w.get('.modal__body').trigger('click');
            expect(w.find('.modal-overlay').exists()).toBe(true);

            await w.get('.modal-overlay').trigger('click');
            expect(w.find('.modal-overlay').exists()).toBe(false);
        });

        it('does not affect the quiz state', async () => {
            const w = await mountOrdered();
            await answerCorrectly(w);
            await w.get('.btn-reference').trigger('click');
            await w.get('.modal__close').trigger('click');

            expect(scores(w)).toEqual(['1 / 1', 'Streak: 1']);
            expect(display(w)).toBe('QRA');
        });
    });
});

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { importFresh, click, $, $$, defined } from '../helpers';

// lessonTasks.ts checks answers with a raw XMLHttpRequest, so swap in a controllable fake.
class FakeXHR {
    static requests: FakeXHR[] = [];
    status = 0;
    responseText = '';
    method = '';
    url = '';
    sent = false;
    onload: (() => void) | null = null;
    constructor() {
        FakeXHR.requests.push(this);
    }
    open(method: string, url: string): void {
        this.method = method;
        this.url = url;
    }
    send(): void {
        this.sent = true;
    }
    respond(status: number, text: string): void {
        this.status = status;
        this.responseText = text;
        this.onload?.();
    }
}

// The nth request made.
const request = (n: number) => defined(FakeXHR.requests[n], `request ${n}`);

// Mirrors templates/layout/default.twig (body language), components/contentBlocks.twig (sidebar +
// lesson progress), contentBlocks/chapter.twig, contentBlocks/taskDone.twig and
// contentBlocks/sendInAnswer.twig, for lesson entry 42.
const chapter = (nr: number, withProgress = true) => `
    <div class="chapter__wrapper chapter__wrapper--lesson" data-chapter-target="${nr}" id="ch_${nr}">
        <div class="chapter__start">
            <h2 class="chapter__headline">Chapter ${nr}</h2>
            ${withProgress ? '<div><div data-chapter-progress></div></div>' : ''}
        </div>
    </div>`;
const taskDone = (ch: number, t: number) => `
    <div data-lesson-task data-lesson-id="42" data-lesson-ch="${ch}" data-lesson-t="${t}">
        <div class="contentBlocks__task--text">Do the thing</div>
        <button class="contentBlocks__task--button" data-lesson-task-done>Complete</button>
        <div class="lessonTask__icon"></div>
    </div>`;
const sendInAnswer = (ch: number, t: number) => `
    <div data-lesson-task data-lesson-id="42" data-lesson-ch="${ch}" data-lesson-t="${t}">
        <form method="get" baseUrl="https://haxor.test/" onsubmit="return false;">
            <div class="contentBlocks__task--content">
                <label for="a">What is the flag?</label>
                <input type="text" name="a" placeholder="****" data-lesson-task-answer>
            </div>
        </form>
        <div class="contentBlocks__task--buttons">
            <button class="contentBlocks__task--button" data-lesson-task-answer-button>Submit</button>
        </div>
        <div class="lessonTask__icon"></div>
    </div>`;

const lessonPage = (extra = '') => `
    <div class="article__wrapper">
        <div class="article__sidebar lesson">
            <a href="#" data-chapter-button="0" class="active">Intro</a>
            <a href="#ch_1" data-chapter-button="1">Chapter 1</a>
            <a href="#ch_2" data-chapter-button="2">Chapter 2</a>
            <div class="lesson__progress--wrapper"><div class="lesson__progress--bar" data-lesson-progress></div></div>
        </div>
        <div class="article__content">
            <div class="chapter__wrapper" data-chapter-target="0"></div>
            ${chapter(1)}
            ${taskDone(1, 1)}
            ${sendInAnswer(1, 2)}
            ${chapter(2)}
            ${taskDone(2, 1)}
            ${extra}
        </div>
    </div>`;

async function load(body: string, lang = 'en') {
    document.body.setAttribute('data-site-language', lang);
    return importFresh(() => import('../../../resources/js/components/lessonTasks'), body);
}

type LessonStatus = Record<string, Record<string, Record<string, boolean>>>;

const task = (ch: number, t: number) => $(`[data-lesson-ch="${ch}"][data-lesson-t="${t}"]`);
const answerInput = (ch: number, t: number) => $('[data-lesson-task-answer]', HTMLInputElement, task(ch, t));
const doneButton = (ch: number, t: number) => $('[data-lesson-task-done]', task(ch, t));
const answerButton = (ch: number, t: number) => $('[data-lesson-task-answer-button]', task(ch, t));
const stored = (): LessonStatus => JSON.parse(localStorage.getItem('lessonStatus') ?? 'null');
const lessonBar = () => $('[data-lesson-progress]').style.height;
const chapterBar = (nr: number) => $(`[data-chapter-target="${nr}"] [data-chapter-progress]`).style.height;

describe('lessonTasks — inside a lesson', () => {
    beforeEach(() => {
        FakeXHR.requests = [];
        vi.stubGlobal('XMLHttpRequest', FakeXHR);
    });
    afterEach(() => {
        vi.unstubAllGlobals();
        vi.useRealTimers();
    });

    it('starts at 0% progress with no stored state', async () => {
        (await load(lessonPage())).init();

        expect(lessonBar()).toBe('0%');
        expect(chapterBar(1)).toBe('0%');
        expect(chapterBar(2)).toBe('0%');
        expect($$('.complete')).toHaveLength(0);
    });

    it('restores completed tasks and progress from localStorage', async () => {
        localStorage.setItem('lessonStatus', JSON.stringify({ 42: { 1: { 1: true, 2: false }, 2: { 1: true } } }));
        (await load(lessonPage())).init();

        expect(task(1, 1).classList.contains('complete')).toBe(true);
        expect(task(1, 2).classList.contains('complete')).toBe(false);
        expect(task(2, 1).classList.contains('complete')).toBe(true);
        expect(doneButton(1, 1).innerHTML).toBe('Completed');
        expect(parseFloat(lessonBar())).toBeCloseTo(66.67, 1);
        expect(chapterBar(1)).toBe('50%');
        expect(chapterBar(2)).toBe('100%');
    });

    it('uses the Norwegian "done" label on the nb site', async () => {
        localStorage.setItem('lessonStatus', JSON.stringify({ 42: { 1: { 2: true } } }));
        (await load(lessonPage(), 'nb')).init();

        expect(answerButton(1, 2).innerHTML).toBe('Fullført');
    });

    it('"Complete" button marks the task done, persists it and updates progress', async () => {
        (await load(lessonPage())).init();
        const button = doneButton(2, 1);

        click(button);

        expect(task(2, 1).classList.contains('complete')).toBe(true);
        expect(button.innerHTML).toBe('Completed');
        expect(stored()).toEqual({ 42: { 1: {}, 2: { 1: true } } });
        expect(parseFloat(lessonBar())).toBeCloseTo(33.33, 1);
        expect(chapterBar(2)).toBe('100%');
        expect(chapterBar(1)).toBe('0%');
    });

    it('clicking "Complete" on an already completed task changes nothing', async () => {
        localStorage.setItem('lessonStatus', JSON.stringify({ 42: { 2: { 1: true } } }));
        (await load(lessonPage())).init();
        const setItem = vi.spyOn(Storage.prototype, 'setItem');

        click(doneButton(2, 1));

        expect(setItem).not.toHaveBeenCalled();
    });

    it('sends the answer to the check-answer action with lesson/chapter/task params', async () => {
        (await load(lessonPage())).init();
        answerInput(1, 2).value = 'flag one';

        click(answerButton(1, 2));

        expect(FakeXHR.requests).toHaveLength(1);
        const xhr = request(0);
        expect(xhr.method).toBe('GET');
        expect(xhr.url).toBe('https://haxor.test/actions/haxor/lessons/check-answer?le=42&ch=1&t=2&a=flag%20one');
        expect(xhr.sent).toBe(true);
    });

    it('a correct answer completes the task, persists it and updates progress', async () => {
        (await load(lessonPage())).init();
        answerInput(1, 2).value = 'flag';
        click(answerButton(1, 2));

        request(0).respond(200, 'correct');

        expect(task(1, 2).classList.contains('complete')).toBe(true);
        expect(answerButton(1, 2).innerHTML).toBe('Completed');
        expect(stored()['42']?.['1']).toEqual({ 2: true });
        expect(chapterBar(1)).toBe('50%');
        expect(parseFloat(lessonBar())).toBeCloseTo(33.33, 1);
    });

    it('an incorrect answer flashes the button "wrong" for one second and stores nothing', async () => {
        vi.useFakeTimers();
        (await load(lessonPage())).init();
        const button = answerButton(1, 2);
        click(button);

        request(0).respond(200, 'incorrect');

        expect(button.classList.contains('wrong')).toBe(true);
        expect(task(1, 2).classList.contains('complete')).toBe(false);
        expect(localStorage.getItem('lessonStatus')).toBeNull();

        vi.advanceTimersByTime(999);
        expect(button.classList.contains('wrong')).toBe(true);
        vi.advanceTimersByTime(1);
        expect(button.classList.contains('wrong')).toBe(false);
    });

    it('treats a server error as a wrong answer, even if the body says "correct"', async () => {
        (await load(lessonPage())).init();
        const button = answerButton(1, 2);
        click(button);

        request(0).respond(500, 'correct');

        expect(button.classList.contains('wrong')).toBe(true);
        expect(task(1, 2).classList.contains('complete')).toBe(false);
    });

    it('does not re-check an already completed answer task', async () => {
        localStorage.setItem('lessonStatus', JSON.stringify({ 42: { 1: { 2: true } } }));
        (await load(lessonPage())).init();

        click(answerButton(1, 2));

        expect(FakeXHR.requests).toHaveLength(0);
    });

    it('keeps progress for other lessons in localStorage intact', async () => {
        localStorage.setItem('lessonStatus', JSON.stringify({ 7: { 1: { 1: true } } }));
        (await load(lessonPage())).init();

        click(doneButton(1, 1));

        expect(stored()['7']).toEqual({ 1: { 1: true } });
        expect(stored()['42']?.['1']).toEqual({ 1: true });
    });

    // BUG (resources/js/components/lessonTasks.ts, answer buttons): the whole URL is passed through encodeURI,
    // which leaves "&", "#", "+" and "?" unescaped, so an answer containing them is truncated or
    // split into extra query params before it reaches the server.
    it.skip('escapes reserved characters in the submitted answer', async () => {
        (await load(lessonPage())).init();
        answerInput(1, 2).value = 'a&b#c';
        click(answerButton(1, 2));

        expect(new URL(request(0).url).searchParams.get('a')).toBe('a&b#c');
    });

    // A chapter without tasks has no entry in the status object and chapter.twig renders no
    // [data-chapter-progress] for it.
    it('handles a lesson chapter that has no tasks', async () => {
        const lesson = await load(lessonPage(chapter(3, false)));
        expect(() => lesson.init()).not.toThrow();
    });
});

describe('lessonTasks — lesson listing', () => {
    // Mirrors templates/components/parts/_article.twig
    const listing = `
        <div class="articleList__item--progress-bar" data-lesson-module-id="42" data-lesson-module-tasks="4"></div>
        <div class="articleList__item--progress-bar" data-lesson-module-id="43" data-lesson-module-tasks="2"></div>
    `;

    it('sets each lesson\'s progress bar from completed tasks in localStorage', async () => {
        localStorage.setItem('lessonStatus', JSON.stringify({
            42: { 1: { 1: true, 2: false }, 2: { 1: true } },
        }));
        (await load(listing)).init();

        expect($('[data-lesson-module-id="42"]').style.height).toBe('50%');
        // Untouched lessons get no inline height.
        expect($('[data-lesson-module-id="43"]').style.height).toBe('');
    });

    it('does nothing with empty storage', async () => {
        (await load(listing)).init();
        expect($('[data-lesson-module-id="42"]').style.height).toBe('');
    });
});

describe('lessonTasks — other pages', () => {
    it('is a no-op on pages without lesson markup', async () => {
        const lesson = await load('<main><p>Article</p></main>');
        expect(() => lesson.init()).not.toThrow();
        expect(localStorage.getItem('lessonStatus')).toBeNull();
    });
});

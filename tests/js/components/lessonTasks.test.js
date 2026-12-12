import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { importFresh, click } from '../helpers.js';

// lessonTasks.js checks answers with a raw XMLHttpRequest, so swap in a controllable fake.
class FakeXHR {
    static requests = [];
    constructor() {
        this.status = 0;
        this.responseText = '';
        FakeXHR.requests.push(this);
    }
    open(method, url) {
        this.method = method;
        this.url = url;
    }
    send() {
        this.sent = true;
    }
    respond(status, text) {
        this.status = status;
        this.responseText = text;
        this.onload();
    }
}

// Mirrors templates/layout/default.twig (body language), components/contentBlocks.twig (sidebar +
// lesson progress), contentBlocks/chapter.twig, contentBlocks/taskDone.twig and
// contentBlocks/sendInAnswer.twig, for lesson entry 42.
const chapter = (nr, withProgress = true) => `
    <div class="chapter__wrapper chapter__wrapper--lesson" data-chapter-target="${nr}" id="ch_${nr}">
        <div class="chapter__start">
            <h2 class="chapter__headline">Chapter ${nr}</h2>
            ${withProgress ? '<div class="chapter__progress--wrapper"><div class="chapter__progress--bar"></div></div>' : ''}
        </div>
    </div>`;
const taskDone = (ch, t) => `
    <div class="contentBlocks__task--wrapper" data-lesson-id="42" data-lesson-ch="${ch}" data-lesson-t="${t}">
        <div class="contentBlocks__task--text">Do the thing</div>
        <button class="contentBlocks__task--button" data-lesson-task-done>Complete</button>
        <div class="lessonTask__icon"></div>
    </div>`;
const sendInAnswer = (ch, t) => `
    <div class="contentBlocks__task--wrapper" data-lesson-id="42" data-lesson-ch="${ch}" data-lesson-t="${t}">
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

const lessonPage = (lang = 'en', extra = '') => `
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

async function load(body, lang = 'en') {
    document.body.setAttribute('data-site-language', lang);
    return importFresh('/resources/js/components/lessonTasks.js', body);
}

const $ = (s) => document.querySelector(s);
const task = (ch, t) => $(`[data-lesson-ch="${ch}"][data-lesson-t="${t}"]`);
const stored = () => JSON.parse(localStorage.getItem('lessonStatus'));
const lessonBar = () => $('[data-lesson-progress]').style.height;
const chapterBar = (nr) => $(`[data-chapter-target="${nr}"] .chapter__progress--bar`).style.height;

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
        expect(document.querySelectorAll('.complete')).toHaveLength(0);
    });

    it('restores completed tasks and progress from localStorage', async () => {
        localStorage.setItem('lessonStatus', JSON.stringify({ 42: { 1: { 1: true, 2: false }, 2: { 1: true } } }));
        (await load(lessonPage())).init();

        expect(task(1, 1).classList.contains('complete')).toBe(true);
        expect(task(1, 2).classList.contains('complete')).toBe(false);
        expect(task(2, 1).classList.contains('complete')).toBe(true);
        expect(task(1, 1).querySelector('[data-lesson-task-done]').innerHTML).toBe('Completed');
        expect(parseFloat(lessonBar())).toBeCloseTo(66.67, 1);
        expect(chapterBar(1)).toBe('50%');
        expect(chapterBar(2)).toBe('100%');
    });

    it('uses the Norwegian "done" label on the nb site', async () => {
        localStorage.setItem('lessonStatus', JSON.stringify({ 42: { 1: { 2: true } } }));
        (await load(lessonPage(), 'nb')).init();

        expect(task(1, 2).querySelector('[data-lesson-task-answer-button]').innerHTML).toBe('Fullført');
    });

    it('"Complete" button marks the task done, persists it and updates progress', async () => {
        (await load(lessonPage())).init();
        const button = task(2, 1).querySelector('[data-lesson-task-done]');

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

        click(task(2, 1).querySelector('[data-lesson-task-done]'));

        expect(setItem).not.toHaveBeenCalled();
    });

    it('sends the answer to the check-answer action with lesson/chapter/task params', async () => {
        (await load(lessonPage())).init();
        task(1, 2).querySelector('[data-lesson-task-answer]').value = 'flag one';

        click(task(1, 2).querySelector('[data-lesson-task-answer-button]'));

        expect(FakeXHR.requests).toHaveLength(1);
        const [xhr] = FakeXHR.requests;
        expect(xhr.method).toBe('GET');
        expect(xhr.url).toBe('https://haxor.test/actions/haxor/lessons/check-answer?le=42&ch=1&t=2&a=flag%20one');
        expect(xhr.sent).toBe(true);
    });

    it('a correct answer completes the task, persists it and updates progress', async () => {
        (await load(lessonPage())).init();
        task(1, 2).querySelector('[data-lesson-task-answer]').value = 'flag';
        click(task(1, 2).querySelector('[data-lesson-task-answer-button]'));

        FakeXHR.requests[0].respond(200, 'correct');

        expect(task(1, 2).classList.contains('complete')).toBe(true);
        expect(task(1, 2).querySelector('[data-lesson-task-answer-button]').innerHTML).toBe('Completed');
        expect(stored()[42][1]).toEqual({ 2: true });
        expect(chapterBar(1)).toBe('50%');
        expect(parseFloat(lessonBar())).toBeCloseTo(33.33, 1);
    });

    it('an incorrect answer flashes the button "wrong" for one second and stores nothing', async () => {
        vi.useFakeTimers();
        (await load(lessonPage())).init();
        const button = task(1, 2).querySelector('[data-lesson-task-answer-button]');
        click(button);

        FakeXHR.requests[0].respond(200, 'incorrect');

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
        const button = task(1, 2).querySelector('[data-lesson-task-answer-button]');
        click(button);

        FakeXHR.requests[0].respond(500, 'correct');

        expect(button.classList.contains('wrong')).toBe(true);
        expect(task(1, 2).classList.contains('complete')).toBe(false);
    });

    it('does not re-check an already completed answer task', async () => {
        localStorage.setItem('lessonStatus', JSON.stringify({ 42: { 1: { 2: true } } }));
        (await load(lessonPage())).init();

        click(task(1, 2).querySelector('[data-lesson-task-answer-button]'));

        expect(FakeXHR.requests).toHaveLength(0);
    });

    it('keeps progress for other lessons in localStorage intact', async () => {
        localStorage.setItem('lessonStatus', JSON.stringify({ 7: { 1: { 1: true } } }));
        (await load(lessonPage())).init();

        click(task(1, 1).querySelector('[data-lesson-task-done]'));

        expect(stored()[7]).toEqual({ 1: { 1: true } });
        expect(stored()[42][1]).toEqual({ 1: true });
    });

    // BUG (resources/js/components/lessonTasks.js:173): the whole URL is passed through encodeURI,
    // which leaves "&", "#", "+" and "?" unescaped, so an answer containing them is truncated or
    // split into extra query params before it reaches the server.
    it.skip('escapes reserved characters in the submitted answer', async () => {
        (await load(lessonPage())).init();
        task(1, 2).querySelector('[data-lesson-task-answer]').value = 'a&b#c';
        click(task(1, 2).querySelector('[data-lesson-task-answer-button]'));

        expect(new URL(FakeXHR.requests[0].url).searchParams.get('a')).toBe('a&b#c');
    });

    // BUG (resources/js/components/lessonTasks.js:110 / :123): every chapter > 0 gets its progress
    // recalculated, but a chapter without tasks has no entry in the status object (Object.entries
    // of undefined throws) and chapter.twig renders no .chapter__progress--bar for it.
    it.skip('handles a lesson chapter that has no tasks', async () => {
        const lesson = await load(lessonPage('en', chapter(3, false)));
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

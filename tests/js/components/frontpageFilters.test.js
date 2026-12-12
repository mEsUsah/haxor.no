import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import axios from 'axios';
import { importFresh, loadTwig } from '../helpers.js';

vi.mock('axios', () => ({ default: { get: vi.fn() } }));

// The real in-DOM template (templates/sections/homepage.twig) with its `{{ '...'|t }}` strings rendered.
const markup = loadTwig('sections/homepage.twig');

const ERROR_MESSAGE = 'AI search is temporarily unavailable. Please try again.';
const NO_RESULTS_MESSAGE = 'No answer found for that question.';

const articles = [
    { uuid: 'u1', url: '/a/sqli', title: 'SQL injection 101', subject: 'security', language: 'en', image: '/1.webp', teaser: 'Break databases', intro: 'Learn how queries go wrong' },
    { uuid: 'u2', url: '/a/vue', title: 'Vue reactivity', subject: 'programming', language: 'en', image: '/2.webp', teaser: null, intro: 'Proxies everywhere' },
    { uuid: 'u3', url: '/a/brannmur', title: 'Brannmur i hjemmenettet', subject: 'networking', language: 'nb', image: '/3.webp', teaser: 'Sikre ruteren', intro: 'Om iptables' },
    { uuid: 'u4', url: '/a/xss', title: 'Cross-site scripting', subject: 'security', language: 'nb', image: '/4.webp', teaser: '', intro: 'Escaping matters' },
];

const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];

/** Route axios.get by URL. `ask` may be a value, an Error, or a function returning a promise. */
function mockApi({ list = articles, ask = { answer: null, sources: [] } } = {}) {
    axios.get.mockReset();
    axios.get.mockImplementation((url, config) => {
        if (url === '/actions/haxor/articles/all') {
            return list instanceof Error ? Promise.reject(list) : Promise.resolve({ data: list });
        }
        if (url === '/actions/ai-search/ask') {
            if (typeof ask === 'function') return ask(config);
            return ask instanceof Error ? Promise.reject(ask) : Promise.resolve({ data: ask });
        }
        return Promise.reject(new Error(`unexpected url ${url}`));
    });
}

const settle = (ms = 2000) => vi.advanceTimersByTimeAsync(ms);

async function mountPage(api) {
    mockApi(api);
    (await importFresh('/resources/js/components/frontpageFilters.js', markup)).init();
    await settle();
}

const listTitles = () => $$('.articleList__container .articleList__item--headline').map((e) => e.textContent);
const aiRequests = () => axios.get.mock.calls.filter(([url]) => url === '/actions/ai-search/ask');
const searchInput = () => $('input[type=search]');
const aiToggle = () => $('.articleList__search-form .lightswitch');

async function type(value) {
    searchInput().value = value;
    searchInput().dispatchEvent(new Event('input'));
    await settle();
}

async function pressEnter() {
    searchInput().dispatchEvent(new KeyboardEvent('keyup', { key: 'Enter' }));
    await vi.advanceTimersByTimeAsync(0);
}

async function toggleFilter(name) {
    const box = $(`.article-filter--${name}`);
    box.checked = !box.checked;
    box.dispatchEvent(new Event('change'));
    await settle();
}

async function enableAi() {
    aiToggle().click();
    await settle();
}

describe('frontpageFilters', () => {
    beforeEach(() => {
        vi.useFakeTimers();
        vi.spyOn(console, 'log').mockImplementation(() => {});
    });
    afterEach(() => {
        vi.useRealTimers();
    });

    describe('article list', () => {
        it('shows a spinner and fetches all articles on mount', async () => {
            mockApi();
            axios.get.mockReturnValue(new Promise(() => {}));
            (await importFresh('/resources/js/components/frontpageFilters.js', markup)).init();
            await vi.advanceTimersByTimeAsync(0);

            expect(axios.get).toHaveBeenCalledWith('/actions/haxor/articles/all');
            expect($('.thmScoreboard__loading-spinner')).not.toBeNull();
            expect(listTitles()).toEqual([]);
        });

        it('renders every article once loaded, and fades them in', async () => {
            mockApi();
            (await importFresh('/resources/js/components/frontpageFilters.js', markup)).init();
            await vi.advanceTimersByTimeAsync(0);

            // The list is held back for 200ms before being filled in.
            expect(listTitles()).toEqual([]);
            await vi.advanceTimersByTimeAsync(200);
            expect(listTitles()).toEqual(articles.map((a) => a.title));

            await settle();
            expect($('.thmScoreboard__loading-spinner')).toBeNull();
            const items = $$('.articleList__revealItem');
            expect(items.every((i) => i.classList.contains('is-revealed'))).toBe(true);
            expect(items.map((i) => i.style.transitionDelay)).toEqual(['0ms', '60ms', '120ms', '180ms']);
            expect(items[0].getAttribute('href')).toBe('/a/sqli');
        });

        it('caps the staggered fade-in delay at 900ms', async () => {
            const many = Array.from({ length: 20 }, (_, i) => ({ ...articles[0], uuid: `m${i}`, title: `T${i}` }));
            await mountPage({ list: many });

            expect($$('.articleList__revealItem').at(-1).style.transitionDelay).toBe('900ms');
        });

        it('builds one filter per distinct subject and language', async () => {
            await mountPage();

            const filters = $$('.articleList__filters');
            expect([...filters[0].querySelectorAll('input')].map((i) => i.className)).toEqual([
                'article-filter article-filter--security',
                'article-filter article-filter--programming',
                'article-filter article-filter--networking',
            ]);
            expect([...filters[1].querySelectorAll('input')].map((i) => i.getAttribute('aria-label'))).toEqual([
                'Select English filter',
                'Select Norwegian filter',
            ]);
        });

        it('renders nothing (and no filters) for an empty article list', async () => {
            await mountPage({ list: [] });

            expect($('.thmScoreboard__loading-spinner')).toBeNull();
            expect(listTitles()).toEqual([]);
            expect($$('.article-filter')).toHaveLength(0);
        });

        it('keeps the spinner and logs when the article request fails', async () => {
            const error = new Error('500');
            await mountPage({ list: error });

            expect(console.log).toHaveBeenCalledWith(error);
            expect($('.thmScoreboard__loading-spinner')).not.toBeNull();
            expect(listTitles()).toEqual([]);
        });
    });

    describe('filters', () => {
        it('filters by subject, and toggling it again removes the filter', async () => {
            await mountPage();

            await toggleFilter('security');
            expect(listTitles()).toEqual(['SQL injection 101', 'Cross-site scripting']);
            expect($('.article-filter--security').getAttribute('aria-label')).toBe('Deselect security filter');

            await toggleFilter('security');
            expect(listTitles()).toHaveLength(4);
        });

        it('multiple subjects are OR-ed together', async () => {
            await mountPage();
            await toggleFilter('security');
            await toggleFilter('networking');

            expect(listTitles()).toEqual(['SQL injection 101', 'Brannmur i hjemmenettet', 'Cross-site scripting']);
        });

        it('filters by language', async () => {
            await mountPage();
            await toggleFilter('nb');

            expect(listTitles()).toEqual(['Brannmur i hjemmenettet', 'Cross-site scripting']);

            await toggleFilter('nb');
            expect(listTitles()).toHaveLength(4);
            expect($('.article-filter--nb').getAttribute('aria-label')).toBe('Select Norwegian filter');
        });

        it('subject and language filters are AND-ed', async () => {
            await mountPage();
            await toggleFilter('security');
            await toggleFilter('en');

            expect(listTitles()).toEqual(['SQL injection 101']);
        });

        it('clears the list immediately on change, then fills it after 200ms', async () => {
            await mountPage();
            const box = $('.article-filter--programming');
            box.checked = true;
            box.dispatchEvent(new Event('change'));
            await vi.advanceTimersByTimeAsync(0);

            expect(listTitles()).toEqual([]);
            await vi.advanceTimersByTimeAsync(200);
            expect(listTitles()).toEqual(['Vue reactivity']);
        });

        it('the mobile "Filter" button toggles the filter panel', async () => {
            await mountPage();
            const button = $('.articleList__filters-button');

            button.click();
            await settle(0);
            expect(button.classList.contains('active')).toBe(true);
            expect($('.articleList__filters-wrapper').classList.contains('active')).toBe(true);

            button.click();
            await settle(0);
            expect($('.articleList__filters-wrapper').classList.contains('active')).toBe(false);
        });
    });

    describe('text search', () => {
        it.each([
            ['title', 'reactivity', ['Vue reactivity']],
            ['teaser', 'ruteren', ['Brannmur i hjemmenettet']],
            ['subject', 'NETWORK', ['Brannmur i hjemmenettet']],
            ['intro', 'escaping', ['Cross-site scripting']],
        ])('matches on %s, case-insensitively', async (_field, query, expected) => {
            await mountPage();
            await type(query);
            expect(listTitles()).toEqual(expected);
        });

        it('ignores single-character queries', async () => {
            await mountPage();
            await type('x');
            expect(listTitles()).toHaveLength(4);
        });

        it('shows an empty list when nothing matches', async () => {
            await mountPage();
            await type('kubernetes');
            expect(listTitles()).toEqual([]);
        });

        it('debounces typing by 300ms before filtering', async () => {
            await mountPage();
            searchInput().value = 'vue';
            searchInput().dispatchEvent(new Event('input'));
            await vi.advanceTimersByTimeAsync(299);
            expect(listTitles()).toHaveLength(4);

            await settle();
            expect(listTitles()).toEqual(['Vue reactivity']);
        });

        it('combines search with the subject filter', async () => {
            await mountPage();
            await toggleFilter('security');
            await type('scripting');
            expect(listTitles()).toEqual(['Cross-site scripting']);
        });

        it('pressing Enter does not call AI search while it is off', async () => {
            await mountPage();
            await type('how do I stop sqli');
            await pressEnter();
            await settle();

            expect(aiRequests()).toHaveLength(0);
            expect($('.articleList__aiResult')).toBeNull();
        });
    });

    describe('AI search', () => {
        it('switching it on swaps the placeholder, hides filters and the article list', async () => {
            await mountPage();
            expect(searchInput().getAttribute('placeholder')).toBe('Search');
            expect(aiToggle().getAttribute('aria-checked')).toBe('false');
            expect(aiToggle().getAttribute('aria-label')).toBe('Enable AI search');

            await enableAi();

            expect(searchInput().getAttribute('placeholder')).toBe('✨ Search or ask using AI...');
            expect($$('.lightswitch').every((b) => b.classList.contains('is-on'))).toBe(true);
            expect(aiToggle().getAttribute('aria-checked')).toBe('true');
            expect($('.articleList__filters-wrapper')).toBeNull();
            expect(listTitles()).toEqual([]);
        });

        it('both the desktop and mobile switches toggle it', async () => {
            await mountPage();
            $('.articleList__search-toggle--mobile .lightswitch').click();
            await settle();
            expect(aiToggle().classList.contains('is-on')).toBe(true);
        });

        it('asks with the trimmed query on Enter and shows a spinner while waiting', async () => {
            await mountPage({ ask: () => new Promise(() => {}) });
            await enableAi();
            await type('  what is sqli?  ');
            await pressEnter();

            expect(aiRequests()).toEqual([['/actions/ai-search/ask', { params: { query: 'what is sqli?' } }]]);
            expect($('.articleList__aiResult-header').textContent).toBe('AI Answer');
            expect($('.articleList__aiResult .thmScoreboard__loading-spinner')).not.toBeNull();
        });

        it('does not ask for queries shorter than 2 characters', async () => {
            await mountPage();
            await enableAi();
            await type(' a ');
            await pressEnter();

            expect(aiRequests()).toHaveLength(0);
        });

        it('renders the answer as sanitized markdown after a short pause, then reveals source articles', async () => {
            vi.spyOn(HTMLElement.prototype, 'scrollHeight', 'get').mockReturnValue(321);
            await mountPage({
                ask: {
                    answer: 'Use **prepared statements**.\n<img src=x onerror="alert(1)"><script>alert(2)</script>',
                    sources: [{ document_uid: 'u4' }, { document_uid: 'missing' }, { document_uid: 'u1' }],
                },
            });
            await enableAi();
            await type('sqli');
            await pressEnter();
            await vi.advanceTimersByTimeAsync(0);

            // Spinner is gone, but nothing is shown yet.
            expect($('.articleList__aiResult .thmScoreboard__loading-spinner')).toBeNull();
            expect($('.articleList__aiResult-answer')).toBeNull();
            expect($('.articleList__aiResult-error')).toBeNull();

            await vi.advanceTimersByTimeAsync(500);
            const answer = $('.articleList__aiResult-answer');
            expect(answer.querySelector('strong').textContent).toBe('prepared statements');
            expect(answer.querySelector('script')).toBeNull();
            expect(answer.querySelector('img').hasAttribute('onerror')).toBe(false);

            // Matched articles (unknown uids dropped) appear in source order, not yet revealed.
            expect(listTitles()).toEqual(['Cross-site scripting', 'SQL injection 101']);
            expect($$('.articleList__revealItem').map((i) => i.style.transitionDelay)).toEqual(['0ms', '150ms']);
            expect($$('.articleList__revealItem.is-revealed')).toHaveLength(0);

            await settle();
            expect(answer.style.maxHeight).toBe('321px');
            expect($$('.articleList__revealItem.is-revealed')).toHaveLength(2);
        });

        it('grows the result box from the spinner\'s height', async () => {
            vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(80);
            await mountPage({ ask: () => new Promise(() => {}) });
            await enableAi();
            await type('sqli');
            await pressEnter();

            expect($('.articleList__aiResult-body').style.minHeight).toBe('80px');
        });

        it('shows the "no results" message when there is no answer', async () => {
            await mountPage({ ask: { answer: '', sources: [{ document_uid: 'u1' }] } });
            await enableAi();
            await type('unknowable');
            await pressEnter();
            await settle();

            expect($('.articleList__aiResult-error').textContent).toBe(NO_RESULTS_MESSAGE);
            expect($('.articleList__aiResult-answer')).toBeNull();
            // Sources are still matched even without an answer.
            expect(listTitles()).toEqual(['SQL injection 101']);
        });

        it('copes with a response lacking answer and sources', async () => {
            await mountPage({ ask: {} });
            await enableAi();
            await type('anything');
            await pressEnter();
            await settle();

            expect($('.articleList__aiResult-error').textContent).toBe(NO_RESULTS_MESSAGE);
            expect(listTitles()).toEqual([]);
        });

        it('shows the error message from the page when the request fails', async () => {
            const error = new Error('503');
            await mountPage({ ask: error });
            await enableAi();
            await type('sqli');
            await pressEnter();
            await settle();

            expect(console.log).toHaveBeenCalledWith(error);
            expect($('.articleList__aiResult-error').textContent).toBe(ERROR_MESSAGE);
            expect($('.articleList__aiResult .thmScoreboard__loading-spinner')).toBeNull();
            expect(listTitles()).toEqual([]);
        });

        it('a new question clears the previous answer and error', async () => {
            let reply = Promise.reject(new Error('first fails'));
            reply.catch(() => {});
            await mountPage({ ask: () => reply });
            await enableAi();
            await type('first');
            await pressEnter();
            await settle();
            expect($('.articleList__aiResult-error').textContent).toBe(ERROR_MESSAGE);

            reply = Promise.resolve({ data: { answer: 'Second answer', sources: [] } });
            await type('second');
            await pressEnter();
            expect($('.articleList__aiResult-error')).toBeNull();
            await settle();

            expect($('.articleList__aiResult-answer').textContent.trim()).toBe('Second answer');
        });

        it('asking again before the previous answer is revealed only shows the newest answer', async () => {
            const replies = [
                { data: { answer: 'Old answer', sources: [{ document_uid: 'u2' }] } },
                { data: { answer: 'New answer', sources: [{ document_uid: 'u3' }] } },
            ];
            await mountPage({ ask: () => Promise.resolve(replies.shift()) });
            await enableAi();
            await type('first');
            await pressEnter();
            await vi.advanceTimersByTimeAsync(100); // first reply received, reveal pending

            await type('second');
            await pressEnter();
            await settle();

            expect($('.articleList__aiResult-answer').textContent.trim()).toBe('New answer');
            expect(listTitles()).toEqual(['Brannmur i hjemmenettet']);
        });

        // BUG (resources/js/components/frontpageFilters.js:91-131): in-flight requests are never
        // cancelled or sequence-checked, so if an older question's response arrives after a newer
        // one's, the stale answer overwrites the newer one.
        it.skip('ignores a stale response that arrives after a newer one', async () => {
            const pending = [];
            await mountPage({ ask: () => new Promise((resolve) => pending.push(resolve)) });
            await enableAi();
            await type('first');
            await pressEnter();
            await type('second');
            await pressEnter();

            pending[1]({ data: { answer: 'New answer', sources: [] } });
            await vi.advanceTimersByTimeAsync(100);
            pending[0]({ data: { answer: 'Old answer', sources: [] } });
            await settle();

            expect($('.articleList__aiResult-answer').textContent.trim()).toBe('New answer');
        });

        it('switching AI search off resets the answer and replays the filtered list', async () => {
            await mountPage({ ask: { answer: 'An answer', sources: [{ document_uid: 'u1' }] } });
            await toggleFilter('programming');
            await enableAi();
            await type('sqli');
            await pressEnter();
            await settle();
            expect($('.articleList__aiResult-answer')).not.toBeNull();

            aiToggle().click();
            await vi.advanceTimersByTimeAsync(0);
            expect($('.articleList__aiResult')).toBeNull();
            // List is cleared and re-filtered (search "sqli" + programming subject → nothing).
            expect(listTitles()).toEqual([]);
            expect(searchInput().getAttribute('placeholder')).toBe('Search');

            await type('');
            expect(listTitles()).toEqual(['Vue reactivity']);
            expect($$('.articleList__revealItem.is-revealed')).toHaveLength(1);

            // Turning it back on starts from a clean slate.
            await enableAi();
            expect($('.articleList__aiResult')).toBeNull();
        });

        it('switching AI off while an answer is pending cancels its reveal', async () => {
            await mountPage({ ask: { answer: 'Late answer', sources: [{ document_uid: 'u1' }] } });
            await enableAi();
            await type('sqli');
            await pressEnter();
            await vi.advanceTimersByTimeAsync(100);

            aiToggle().click();
            await vi.advanceTimersByTimeAsync(0);
            aiToggle().click();
            await settle();

            expect($('.articleList__aiResult')).toBeNull();
            expect(listTitles()).toEqual([]);
        });
    });

    it('is a no-op without the mountpoint', async () => {
        axios.get.mockReset();
        const filters = await importFresh('/resources/js/components/frontpageFilters.js', '<main></main>');
        expect(() => filters.init()).not.toThrow();
        expect(axios.get).not.toHaveBeenCalled();
    });
});

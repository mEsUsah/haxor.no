import { describe, it, expect, vi, beforeEach } from 'vitest';
import axios from 'axios';
import { importFresh, flushPromises, loadTwig } from '../helpers.js';

vi.mock('axios', () => ({ default: { get: vi.fn() } }));

const markup = loadTwig('components/contentBlocks/thmScoreboard.twig');
const load = (html = markup) => importFresh('/resources/js/components/thmList.js', html);
const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];

const user = (username, country, points) => ({ username, country, points, avatar: `/a/${username}.png` });

// The endpoint really spells it "contries".
const response = {
    data: {
        scoreboard: [
            user('alice', 'no', 1234567),
            user('mEsUsah', 'no', 98765),
            user('bob', 'se', 4321),
            user('carl', 'dk', 12),
        ],
        contries: ['no', 'se', 'dk'],
    },
};

async function mountWith(res) {
    axios.get.mockReset();
    if (res instanceof Error) {
        axios.get.mockRejectedValue(res);
    } else {
        axios.get.mockResolvedValue(res);
    }
    (await load()).init();
    await flushPromises();
}

const usernames = () => $$('.thmScoreboard__table tbody tr').map((tr) => tr.id);

describe('thmList', () => {
    beforeEach(() => {
        vi.spyOn(console, 'log').mockImplementation(() => {});
    });

    it('shows a spinner while the scoreboard loads, then fetches it', async () => {
        axios.get.mockReset();
        axios.get.mockReturnValue(new Promise(() => {}));
        (await load()).init();

        expect(axios.get).toHaveBeenCalledWith('/actions/haxor/thm');
        expect($('.thmScoreboard__loading-spinner')).not.toBeNull();
        expect($('.thmScoreboard__table')).toBeNull();
    });

    it('renders ranked rows with avatar, profile link, flag and space-grouped points', async () => {
        await mountWith(response);

        expect($('.thmScoreboard__loading')).toBeNull();
        expect(usernames()).toEqual(['alice', 'mEsUsah', 'bob', 'carl']);

        const first = $('tr#alice');
        expect(first.querySelector('th').textContent).toBe('1');
        expect(first.querySelector('img').getAttribute('src')).toBe('/a/alice.png');
        expect(first.querySelector('a').getAttribute('href')).toBe('https://tryhackme.com/p/alice');
        expect(first.querySelector('.thmScoreboard__flag').className).toContain('thmScoreboard__flag--no');
        expect(first.querySelector('.thmScoreboard__score').textContent).toBe('1 234 567');
        expect(first.querySelector('.thmScoreboard__userLink').getAttribute('href')).toBe('#alice');

        expect($('tr#bob .thmScoreboard__score').textContent).toBe('4 321');
        expect($('tr#carl .thmScoreboard__score').textContent).toBe('12');
    });

    it('highlights the site owner\'s account only', async () => {
        await mountWith(response);

        expect($$('.thmScoreboard__me').map((a) => a.textContent.trim())).toEqual(['mEsUsah']);
    });

    it('renders one checked country filter per country', async () => {
        await mountWith(response);

        const boxes = $$('.thmScoreboard__filters input[type=checkbox]');
        expect(boxes.map((b) => b.value)).toEqual(['no', 'se', 'dk']);
        expect(boxes.every((b) => b.checked)).toBe(true);
        expect($('label[for="thmScoreboard__country--se"]')).not.toBeNull();
    });

    it('unchecking a country hides its users and re-ranks the rest', async () => {
        await mountWith(response);

        const no = $('#thmScoreboard__country--no');
        no.checked = false;
        no.dispatchEvent(new Event('change'));
        await flushPromises();

        expect(usernames()).toEqual(['bob', 'carl']);
        expect($('tr#bob th').textContent).toBe('1');
    });

    it('shows no rows when every country is unchecked', async () => {
        await mountWith(response);

        for (const box of $$('.thmScoreboard__filters input')) {
            box.checked = false;
            box.dispatchEvent(new Event('change'));
            await flushPromises();
        }

        expect(usernames()).toEqual([]);
    });

    it('caps the table at 100 rows', async () => {
        const scoreboard = Array.from({ length: 150 }, (_, i) => user(`u${i}`, 'no', 1000 - i));
        await mountWith({ data: { scoreboard, contries: ['no'] } });

        expect(usernames()).toHaveLength(100);
        expect(usernames().at(-1)).toBe('u99');
    });

    it('handles an empty scoreboard', async () => {
        await mountWith({ data: { scoreboard: [], contries: [] } });

        expect($('.thmScoreboard__table')).not.toBeNull();
        expect(usernames()).toEqual([]);
    });

    it('keeps the spinner and logs when the request fails', async () => {
        const error = new Error('network');
        await mountWith(error);

        expect(console.log).toHaveBeenCalledWith(error);
        expect($('.thmScoreboard__loading-spinner')).not.toBeNull();
        expect($('.thmScoreboard__table')).toBeNull();
    });

    it('is a no-op without the scoreboard block', async () => {
        axios.get.mockReset();
        const thm = await load('<main></main>');
        expect(() => thm.init()).not.toThrow();
        expect(axios.get).not.toHaveBeenCalled();
    });
});

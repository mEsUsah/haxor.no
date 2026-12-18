import { describe, it, expect, vi, beforeEach } from 'vitest';
import type { ThmResponse, ThmUser } from '../../../resources/js/components/thmList';
import { importFresh, flushPromises, loadTwig, $, $$, find } from '../helpers';

const { get } = vi.hoisted(() => ({ get: vi.fn<(url: string) => Promise<{ data: ThmResponse }>>() }));
vi.mock('axios', () => ({ default: { get } }));

const markup = loadTwig('components/contentBlocks/thmScoreboard.twig');
const load = (html = markup) => importFresh(() => import('../../../resources/js/components/thmList'), html);

const user = (username: string, country: string, points: number): ThmUser => ({ username, country, points, avatar: `/a/${username}.png` });

// The endpoint really spells it "contries".
const response: { data: ThmResponse } = {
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

async function mountWith(res: { data: ThmResponse } | Error): Promise<void> {
    get.mockReset();
    if (res instanceof Error) {
        get.mockRejectedValue(res);
    } else {
        get.mockResolvedValue(res);
    }
    (await load()).init();
    await flushPromises();
}

const usernames = () => $$('[data-thm-table] tbody tr').map((tr) => tr.id);

describe('thmList', () => {
    beforeEach(() => {
        vi.spyOn(console, 'log').mockImplementation(() => {});
    });

    it('shows a spinner while the scoreboard loads, then fetches it', async () => {
        get.mockReset();
        get.mockReturnValue(new Promise(() => {}));
        (await load()).init();

        expect(get).toHaveBeenCalledWith('/actions/haxor/thm');
        expect(find('[data-thm-spinner]')).not.toBeNull();
        expect(find('[data-thm-table]')).toBeNull();
    });

    it('renders ranked rows with avatar, profile link, flag and space-grouped points', async () => {
        await mountWith(response);

        expect(find('[data-thm-loading]')).toBeNull();
        expect(usernames()).toEqual(['alice', 'mEsUsah', 'bob', 'carl']);

        const first = $('tr#alice');
        expect($('th', first).textContent).toBe('1');
        expect($('img', first).getAttribute('src')).toBe('/a/alice.png');
        expect($('a', first).getAttribute('href')).toBe('https://tryhackme.com/p/alice');
        expect($('[data-flag]', first).getAttribute('data-flag')).toBe('no');
        expect($('[data-thm-score]', first).textContent).toBe('1 234 567');
        expect($('[data-thm-user-link]', first).getAttribute('href')).toBe('#alice');

        expect($('tr#bob [data-thm-score]').textContent).toBe('4 321');
        expect($('tr#carl [data-thm-score]').textContent).toBe('12');
    });

    it('highlights the site owner\'s account only', async () => {
        await mountWith(response);

        expect($$('[data-me]').map((a) => a.textContent.trim())).toEqual(['mEsUsah']);
    });

    it('renders one checked country filter per country', async () => {
        await mountWith(response);

        const boxes = $$('[data-thm-filters] input[type=checkbox]', HTMLInputElement);
        expect(boxes.map((b) => b.value)).toEqual(['no', 'se', 'dk']);
        expect(boxes.every((b) => b.checked)).toBe(true);
        expect(find('label[for="thmScoreboard__country--se"]')).not.toBeNull();
    });

    it('unchecking a country hides its users and re-ranks the rest', async () => {
        await mountWith(response);

        const no = $('#thmScoreboard__country--no', HTMLInputElement);
        no.checked = false;
        no.dispatchEvent(new Event('change'));
        await flushPromises();

        expect(usernames()).toEqual(['bob', 'carl']);
        expect($('tr#bob th').textContent).toBe('1');
    });

    it('shows no rows when every country is unchecked', async () => {
        await mountWith(response);

        for (const box of $$('[data-thm-filters] input', HTMLInputElement)) {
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

        expect(find('[data-thm-table]')).not.toBeNull();
        expect(usernames()).toEqual([]);
    });

    it('replaces the spinner with a message and logs when the request fails', async () => {
        const error = new Error('network');
        await mountWith(error);

        expect(console.log).toHaveBeenCalledWith(error);
        expect(find('[data-thm-spinner]')).toBeNull();
        expect(find('[data-thm-table]')).toBeNull();
        expect($('[data-thm-error]').textContent).toBe('The TryHackMe scoreboard is unavailable right now. Please try again later.');
    });

    it('is a no-op without the scoreboard block', async () => {
        get.mockReset();
        const thm = await load('<main></main>');
        expect(() => thm.init()).not.toThrow();
        expect(get).not.toHaveBeenCalled();
    });
});

// Full-page screenshots of key pages at desktop and mobile widths, used to
// compare the site before and after styling changes.
//
//   ddev npm run dev            (in another terminal; dev uses the Vite server)
//   ddev exec node tests/visual/capture.ts <name> [page-filter,...]
//   ddev exec COLOR_SCHEME=dark node tests/visual/capture.ts <name>   (dark mode)
//
// Screenshots go to tests/visual/shots/<name>/ (gitignored): <page>.<viewport>.png
// (full page) and <page>.<viewport>.top.png (first screen).
import { chromium } from '@playwright/test';
import { mkdir } from 'node:fs/promises';

const BASE = process.env['PRIMARY_SITE_URL'] || 'https://haxor.no.ddev.site';

// A page path, or [path, selector, action] for a page after an interaction.
type Target = string | [path: string, selector: string, action?: 'click' | 'hover' | 'jsclick'];

export const PAGES: Record<string, Target> = {
    'home-en': '/en/',
    'home-no': '/no/',
    'article': '/en/article/hosting-geoserver',
    'article-formula': '/en/article/resistors-in-circuits',
    'article-lists': '/en/article/python-level-up',
    'article-chart': '/en/article/cpu-vs-gpu-for-vr',
    'article-quote': '/no/artikkel/git-og-github',
    'article-tryhackme': '/en/article/tryhackme',
    'article-slider': '/en/article/analogue-pocket-everdrive',
    'article-infobox': '/en/article/aide',
    'article-file': '/en/article/ace-combat-7-pc',
    'about-me': '/en/about-me',
    'about-blog': '/en/about-blog',
    'ctf-writeups': '/en/ctf-writeup',
    'ctf-writeup': '/en/ctf-writeup/fixit',
    'courses': '/no/kurs',
    'books': '/no/book',
    'lesson': '/no/leksjon/microbit-skumrings-rele',
    'portfolio-qcodes': '/en/portfolio/q-codes',
    'portfolio-phonetic': '/en/portfolio/phonetic-alphabet',
    'portfolio-service2port': '/en/portfolio/service2port',
    'portfolio-prefix2netmask': '/en/portfolio/prefix2netmask',
    'portfolio-thm': '/en/portfolio/thm-scoreboard',
    'portfolio-snake': '/no/portfolio/snake',
    'not-found': '/en/this-page-does-not-exist',
    // Interactions: [path, selector, 'click' | 'hover' | 'jsclick']. jsclick clicks
    // through the DOM, for elements that are hidden until hover.
    'menu-open': ['/en/article/hosting-geoserver', '[data-menu-button]'],
    'menu-open-no': ['/no/', '[data-menu-button]'],
    'home-card-hover': ['/en/', '[data-frontpage-filter-vue] a[href*="/article/"]', 'hover'],
    'home-filters-open': ['/en/', '[data-frontpage-filter-vue] button:has-text("Filter")'],
    'home-ai-on': ['/en/', '[data-frontpage-filter-vue] button[role=switch]:visible'],
    'about-accordion-open': ['/en/about-me', '[data-button-accordian]'],
    'about-cert-hover': ['/en/about-me', 'div:has(> [data-open-modal])', 'hover'],
    'about-cert-modal': ['/en/about-me', '[data-open-modal]', 'jsclick'],
    'lesson-task-done': ['/no/leksjon/microbit-skumrings-rele', '[data-lesson-task-done]'],
    'lesson-answer-wrong': ['/no/leksjon/microbit-skumrings-rele', '[data-lesson-task-answer-button]'],
    'thm-row-target': ['/en/portfolio/thm-scoreboard', 'table tbody a[href^="#"]', 'jsclick'],
    'prefix2netmask-wrong': ['/en/portfolio/prefix2netmask', '#prefix2netmask__checkbutton'],
    'service2port-wrong': ['/en/portfolio/service2port', '#service2port__checkbutton'],
};

// The TryHackMe scoreboard comes from a live API, so it is answered with fixed data.
const avatar = 'data:image/svg+xml,' + encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><rect width="10" height="10" fill="#5a8"/></svg>',
);
const THM_USERS: [username: string, country: string, points: number][] = [
    ['alice', 'se', 1234567], ['mEsUsah', 'no', 987654], ['bob', 'dk', 54321],
    ['carl', 'fi', 4321], ['dina', 'is', 321], ['erik', 'no', 21],
];
const THM_SCOREBOARD = {
    contries: ['no', 'se', 'dk', 'fi', 'is'],
    scoreboard: THM_USERS.map(([username, country, points]) => ({ username, country, points, avatar })),
};

const VIEWPORTS = {
    desktop: { width: 1440, height: 900 },
    mobile: { width: 390, height: 844 },
};

const [name = 'current', filter = ''] = process.argv.slice(2);
const colorScheme = process.env['COLOR_SCHEME'] === 'dark' ? 'dark' : 'light';
const outDir = new URL(`./shots/${name}/`, import.meta.url).pathname;
await mkdir(outDir, { recursive: true });

const browser = await chromium.launch();
for (const [vpName, viewport] of Object.entries(VIEWPORTS)) {
    const context = await browser.newContext({
        viewport,
        ignoreHTTPSErrors: true,
        reducedMotion: 'reduce',
        colorScheme,
        isMobile: vpName === 'mobile',
        hasTouch: vpName === 'mobile',
    });
    for (const [pageName, target] of Object.entries(PAGES)) {
        const [path, selector, action = 'click'] = Array.isArray(target) ? target : [target];
        if (filter && !filter.split(',').some((f) => pageName.includes(f))) continue;
        const page = await context.newPage();
        await page.route('**/actions/haxor/thm', (route) => route.fulfill({ json: THM_SCOREBOARD }));
        try {
            await page.goto(BASE + path, { waitUntil: 'load', timeout: 30000 });
            // Load lazy images and let Vue apps fetch their data.
            await page.evaluate(async () => {
                for (let y = 0; y < document.body.scrollHeight; y += 600) {
                    window.scrollTo(0, y);
                    await new Promise((r) => setTimeout(r, 50));
                }
                window.scrollTo(0, 0);
            });
            await page.waitForLoadState('networkidle', { timeout: 5000 }).catch(() => {});
            await page.waitForTimeout(1500);
            if (selector) {
                const element = page.locator(selector).first();
                if (action === 'jsclick') {
                    await element.evaluate((el) => { if (el instanceof HTMLElement) el.click(); });
                    await page.waitForTimeout(800);
                } else if (await element.isVisible()) {
                    await (action === 'hover' ? element.hover() : element.click());
                    await page.waitForTimeout(800);
                }
            }
            await page.screenshot({ path: `${outDir}${pageName}.${vpName}.png`, fullPage: true });
            await page.screenshot({ path: `${outDir}${pageName}.${vpName}.top.png` });
            console.log(`ok   ${pageName}.${vpName}`);
        } catch (e) {
            console.log(`FAIL ${pageName}.${vpName}: ${(e instanceof Error ? e.message : String(e)).split('\n')[0]}`);
        }
        await page.close();
    }
    await context.close();
}
await browser.close();

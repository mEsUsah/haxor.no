import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { vi } from 'vitest';

const root = resolve(import.meta.dirname, '../..');

/**
 * Load a Twig template and render the trivial Twig bits it contains, so fixtures mirror the
 * real markup. Only `{{ 'Text'|t }}` translations are supported — anything else is left as is.
 */
export function loadTwig(path) {
    const source = readFileSync(resolve(root, 'templates', path), 'utf8');
    return source.replace(/\{\{\s*'([^']*)'\s*\|\s*t\s*\}\}/g, '$1');
}

/**
 * Several modules query the DOM when they are first evaluated, so set the DOM first and then
 * import a fresh copy of the module.
 */
export async function importFresh(path, html = null) {
    if (html !== null) {
        document.body.innerHTML = html;
    }
    vi.resetModules();
    const mod = await import(path);
    return mod.default;
}

/** Let pending promise callbacks (e.g. mocked axios responses) run. */
export async function flushPromises() {
    for (let i = 0; i < 5; i++) {
        await new Promise((r) => (vi.isFakeTimers() ? queueMicrotask(r) : setTimeout(r, 0)));
    }
}

export function click(el) {
    el.dispatchEvent(new MouseEvent('click', { bubbles: true }));
}

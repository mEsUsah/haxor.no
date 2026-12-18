import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { vi } from 'vitest';

const root = resolve(import.meta.dirname, '../..');

/**
 * Load a Twig template and render the trivial Twig bits it contains, so fixtures mirror the
 * real markup. Only `{{ 'Text'|t }}` translations are supported — anything else is left as is.
 */
export function loadTwig(path: string): string {
    const source = readFileSync(resolve(root, 'templates', path), 'utf8');
    return source.replace(/\{\{\s*'([^']*)'\s*\|\s*t\s*\}\}/g, '$1');
}

/**
 * Several modules query the DOM when they are first evaluated, so set the DOM first and then
 * import a fresh copy of the module. Pass the import as a function, e.g.
 * `importModuleFresh(() => import('../../../resources/js/components/theme'), html)`.
 */
export async function importModuleFresh<M>(load: () => Promise<M>, html: string | null = null): Promise<M> {
    if (html !== null) {
        document.body.innerHTML = html;
    }
    vi.resetModules();
    return load();
}

/** importModuleFresh() for a module's default export. */
export async function importFresh<T>(load: () => Promise<{ default: T }>, html: string | null = null): Promise<T> {
    return (await importModuleFresh(load, html)).default;
}

/** Let pending promise callbacks (e.g. mocked axios responses) run. */
export async function flushPromises(): Promise<void> {
    for (let i = 0; i < 5; i++) {
        await new Promise<void>((r) => (vi.isFakeTimers() ? queueMicrotask(r) : setTimeout(r, 0)));
    }
}

export function click(el: Element): void {
    el.dispatchEvent(new MouseEvent('click', { bubbles: true }));
}

// A DOM class, such as HTMLInputElement.
type ElementType<T extends Element> = abstract new (...args: never[]) => T;

/** The first element matching selector; fails the test when there is none, or it is not a `type`. */
export function $(selector: string, root?: ParentNode): HTMLElement;
export function $<T extends Element>(selector: string, type: ElementType<T>, root?: ParentNode): T;
export function $(selector: string, typeOrRoot?: ElementType<Element> | ParentNode, root: ParentNode = document): Element {
    const type = typeof typeOrRoot === 'function' ? typeOrRoot : HTMLElement;
    const scope = typeof typeOrRoot === 'object' ? typeOrRoot : root;
    const element = scope.querySelector(selector);
    const found = element?.nodeName ?? 'none';
    if (element instanceof type) {
        return element;
    }
    throw new Error(`Expected a ${type.name} matching ${selector}, found ${found}`);
}

/** Every element matching selector; fails the test when one is not a `type`. */
export function $$(selector: string, root?: ParentNode): HTMLElement[];
export function $$<T extends Element>(selector: string, type: ElementType<T>, root?: ParentNode): T[];
export function $$(selector: string, typeOrRoot?: ElementType<Element> | ParentNode, root: ParentNode = document): Element[] {
    const type = typeof typeOrRoot === 'function' ? typeOrRoot : HTMLElement;
    const scope = typeof typeOrRoot === 'object' ? typeOrRoot : root;
    return [...scope.querySelectorAll(selector)].map((element) => {
        const found = element.nodeName;
        if (element instanceof type) {
            return element;
        }
        throw new Error(`Expected a ${type.name} matching ${selector}, found ${found}`);
    });
}

/** The first element matching selector, or null: for checking that something is (not) there. */
export function find(selector: string): Element | null {
    return document.querySelector(selector);
}

/** value, failing the test when it is null or undefined. */
export function defined<T>(value: T | null | undefined, what = 'value'): T {
    if (value === null || value === undefined) {
        throw new Error(`Expected ${what} to be defined`);
    }
    return value;
}

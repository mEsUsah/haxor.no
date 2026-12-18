import { afterEach } from 'vitest';

// Components attach listeners to window (scroll/resize) and document (keydown, themechange) on
// init(). Since jsdom's window and document live for the whole test file, remove them after
// each test so handlers from an earlier test don't run against a DOM that has since been
// replaced.
type Tracked = [
    target: EventTarget,
    type: string,
    listener: EventListenerOrEventListenerObject,
    options: boolean | AddEventListenerOptions | undefined,
];
const tracked: Tracked[] = [];

function track(target: Window | Document, types: string[]): void {
    const originalAdd = target.addEventListener;
    target.addEventListener = function (
        this: EventTarget,
        type: string,
        listener: EventListenerOrEventListenerObject | null,
        options?: boolean | AddEventListenerOptions,
    ): void {
        if (!listener) {
            return; // adding a null listener does nothing
        }
        if (types.includes(type)) {
            tracked.push([this, type, listener, options]);
        }
        originalAdd.call(this, type, listener, options);
    };
}

track(window, ['scroll', 'resize']);
track(document, ['keydown', 'themechange']);

afterEach(() => {
    tracked.splice(0).forEach(([target, type, listener, options]) => target.removeEventListener(type, listener, options));
    document.body.innerHTML = '';
    localStorage.clear();
});

import { afterEach } from 'vitest';

// Components attach scroll/resize listeners to window on init(). Since jsdom's window lives for
// the whole test file, remove them after each test so handlers from an earlier test don't run
// against a DOM that has since been replaced.
const tracked = [];
const originalAdd = window.addEventListener;
window.addEventListener = function (type, listener, options) {
    if (type === 'scroll' || type === 'resize') {
        tracked.push([type, listener, options]);
    }
    return originalAdd.call(this, type, listener, options);
};

afterEach(() => {
    tracked.splice(0).forEach(([type, listener, options]) => window.removeEventListener(type, listener, options));
    document.body.innerHTML = '';
    localStorage.clear();
});

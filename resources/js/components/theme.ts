// Light and dark mode (see docs/styleguide.md).
//
// The page follows the device setting until the visitor presses the theme
// "Dark mode" switch ([data-theme-toggle] in the menu, templates/partials/header.twig). The choice is
// kept in localStorage and put on <html data-theme="..."> before the page is
// drawn by the inline script in templates/layout/default.twig. Picking the same
// theme as the device forgets the choice, so the page follows the device again.
//
// Whenever the theme changes, a "themechange" event is sent on document, with
// { theme: "light" | "dark" } as its detail, for scripts that paint their own
// colours (such as chart.ts). Its type is declared in types/globals.d.ts.

export type Theme = "light" | "dark";

export const STORAGE_KEY = "theme";

// jsdom and old browsers have no matchMedia.
const media = (): MediaQueryList | undefined => window.matchMedia?.("(prefers-color-scheme: dark)");

function systemTheme(): Theme {
    return media()?.matches ? "dark" : "light";
}

export function currentTheme(): Theme {
    const chosen = document.documentElement.dataset["theme"];
    return chosen === "light" || chosen === "dark" ? chosen : systemTheme();
}

export function setTheme(theme: Theme): void {
    const root = document.documentElement;

    try {
        if (theme === systemTheme()) {
            localStorage.removeItem(STORAGE_KEY);
        } else {
            localStorage.setItem(STORAGE_KEY, theme);
        }
    } catch {
        // Storage can be blocked; the choice then lasts until the next page.
    }

    if (theme === systemTheme()) {
        delete root.dataset["theme"];
    } else {
        root.dataset["theme"] = theme;
    }
    changed();
}

// The value of a colour from @theme in resources/css/site.css ("ink",
// "surface"...) as the browser draws it now, e.g. "rgb(0, 0, 0)". Colours that
// differ by mode are light-dark() values, which only the browser can resolve.
export function themeColor(name: string, fallback = "#000"): string {
    const probe = document.createElement("span");
    probe.style.color = `var(--color-${name})`;
    probe.style.display = "none";
    document.body.append(probe);
    const color = getComputedStyle(probe).color;
    probe.remove();
    return color.startsWith("rgb") ? color : fallback;
}

function changed(): void {
    const theme = currentTheme();

    document.querySelectorAll("[data-theme-toggle]").forEach((button) => {
        button.setAttribute("aria-checked", String(theme === "dark"));
    });
    document.dispatchEvent(new CustomEvent("themechange", { detail: { theme } }));
}

export default {
    init(): void {
        document.querySelectorAll("[data-theme-toggle]").forEach((button) => {
            button.setAttribute("aria-checked", String(currentTheme() === "dark"));
            button.addEventListener("click", () => setTheme(currentTheme() === "dark" ? "light" : "dark"));
        });

        // Follow the device while no theme is chosen. Very old Safari has no
        // addEventListener on MediaQueryList.
        media()?.addEventListener?.("change", () => {
            if (!document.documentElement.dataset["theme"]) {
                changed();
            }
        });
    },
};

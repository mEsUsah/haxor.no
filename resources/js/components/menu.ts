// The header's height without the admin bar (templates/partials/header.twig).
const HEADER = 71;

// Small scroll reversals, like a trackpad settling, are not a change of direction.
const JITTER = 8;

interface MenuElements {
    button: HTMLElement | null;
    menu: HTMLElement | null;
    backdrop: HTMLElement | null;
}

function elements(): MenuElements {
    return {
        button: document.querySelector<HTMLElement>("[data-menu-button]"),
        menu: document.querySelector<HTMLElement>("[data-site-menu]"),
        backdrop: document.querySelector<HTMLElement>("[data-menu-backdrop]"),
    };
}

function isOpen(): boolean {
    return elements().button?.classList.contains("is-active") ?? false;
}

function setOpen(open: boolean): void {
    const { button, menu, backdrop } = elements();

    [button, menu, backdrop].forEach((element) => element?.classList.toggle("is-active", open));
    button?.setAttribute("aria-expanded", String(open));
}

export default {
    init(): void {
        const header = document.querySelector<HTMLElement>("[data-header]");
        const sidebar = document.querySelector("[data-article-sidebar]");
        const { button, backdrop } = elements();

        if (!header) {
            return;
        }

        let last = 0;

        window.addEventListener("scroll", () => {
            const top = Math.max(window.pageYOffset || document.documentElement.scrollTop, 0);

            if (Math.abs(top - last) < JITTER) {
                return;
            }

            // The header stays while the menu hangs from it. Within its own height
            // (taller with the admin bar) it always shows, since hiding it would
            // only uncover the top of the page.
            const show = isOpen() || top < Math.max(HEADER, header.offsetHeight) || top < last;
            last = top;

            header.classList.toggle("active", show);
            sidebar?.classList.toggle("menuOpen", show);
        }, { passive: true });

        button?.addEventListener("click", () => setOpen(!isOpen()));
        backdrop?.addEventListener("click", () => setOpen(false));

        document.addEventListener("keydown", (event) => {
            if (event.key === "Escape" && isOpen()) {
                setOpen(false);
                elements().button?.focus();
            }
        });
    },

    close(): void {
        setOpen(false);
    },
};

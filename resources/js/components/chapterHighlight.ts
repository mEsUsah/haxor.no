import menu from "./menu";

/**
 * Highlights the chapter the reader is in, both in the article sidebar ([data-chapter-button])
 * and in the content list of the site menu ([data-chapter-button-menu]).
 *
 * The current chapter is the last one whose top has scrolled past the top third of the
 * window; before the first chapter it is the intro ("0").
 */
export default {
    init(): void {
        const chapterTargets = [...document.querySelectorAll("[data-chapter-target]")];
        const chapterButtons = [...document.querySelectorAll("[data-chapter-button], [data-chapter-button-menu]")];
        if (!chapterButtons.length) return;

        let currentChapter: string | null = null;

        const highlight = (): void => {
            const threshold = window.innerHeight / 3;
            let chapterId: string | null = "0";
            chapterTargets.forEach((element) => {
                if (element.getBoundingClientRect().top <= threshold) {
                    chapterId = element.getAttribute("data-chapter-target");
                }
            });
            if (chapterId === currentChapter) return;
            currentChapter = chapterId;

            chapterButtons.forEach((button) => {
                const buttonId = button.getAttribute("data-chapter-button") ?? button.getAttribute("data-chapter-button-menu");
                button.classList.toggle("active", buttonId === chapterId);
            });
        };

        let scheduled = false;
        window.addEventListener("scroll", () => {
            if (scheduled) return;
            scheduled = true;
            requestAnimationFrame(() => {
                scheduled = false;
                highlight();
            });
        }, { passive: true });
        window.addEventListener("resize", highlight);
        highlight();

        document.querySelectorAll("[data-chapter-button-menu]").forEach((button) => {
            button.addEventListener("click", () => menu.close());
        });
    },
};

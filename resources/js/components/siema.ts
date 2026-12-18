import Siema from 'siema';

// Navigation dot; "is-active" marks the current slide.
const DOT_CLASSES = "mx-[3px] size-3 cursor-pointer rounded-full bg-ink [&.is-active]:size-2 [&.is-active]:border-2 [&.is-active]:border-solid [&.is-active]:border-ink [&.is-active]:bg-field";
const ACTIVE_CLASS = "is-active";

// Portrait images are sized to the landscape slides' 1248x700 ratio.
const RATIO = 1248 / 700;

function resizeImages(portraits: NodeListOf<HTMLImageElement>): void {
    for (const image of portraits) {
        // remove the inline styles to allow calculation
        image.style.height = "0";
        image.style.width = "";

        // set the height and width
        image.style.height = image.width / RATIO + "px";
        image.style.width = "auto";
    }
}

interface SiemaComponent {
    _siemaWrappers: NodeListOf<HTMLElement> | null;
    _siemaImagesPortrait: NodeListOf<HTMLImageElement> | null;
    init(): void;
}

const siemaComponent: SiemaComponent = {
    _siemaWrappers: null,
    _siemaImagesPortrait: null,
    init() {
        this._siemaWrappers = document.querySelectorAll<HTMLElement>("[data-siema]");
        this._siemaImagesPortrait = document.querySelectorAll<HTMLImageElement>("img[data-siema-portrait]");

        if (!this._siemaWrappers) {
            return;
        }

        for (const wrapper of this._siemaWrappers) {
            const track = wrapper.querySelector<HTMLElement>('[data-siema-track]');
            if (!track) {
                continue;
            }

            const siema: Siema = new Siema({
                selector    : track,
                duration    : 200,
                easing      : 'ease-out',
                perPage     : 1,
                startIndex  : 0,
                draggable   : true,
                multipleDrag: true,
                threshold   : 20,
                loop        : true,
                rtl         : false,
                onInit      : () => {},
                onChange    : () => {
                    const dots    = wrapper.querySelectorAll("[data-siema-dot]");
                    const current = siema.currentSlide;

                    dots.forEach((element) => {
                        element.classList.remove(ACTIVE_CLASS);
                    });

                    const queryString = "[data-siema-dot='" + current + "']";
                    const activeDot   = wrapper.querySelector(queryString);

                    activeDot?.classList.add(ACTIVE_CLASS);
                },
            });

            const rightArrow = wrapper.querySelector("[data-siema-right]");
            const leftArrow  = wrapper.querySelector("[data-siema-left]");

            if (leftArrow && rightArrow) {
                rightArrow.addEventListener("click", () => {
                    siema.next();
                });
                leftArrow.addEventListener("click", () => {
                    siema.prev();
                });
            }

            // With loop: true, Siema wraps the slides in one element with a clone of the
            // last slide before them and of the first after them.
            const dots  = wrapper.querySelector("[data-siema-dots]");
            const nodes = (track.firstElementChild?.childElementCount ?? 0) - 2;

            if (dots && nodes > 1) {
                for (let i = 0; i < nodes; i++) {
                    const dot = document.createElement("div");

                    dot.setAttribute("data-siema-dot", String(i));
                    dot.className = DOT_CLASSES;

                    if (i === 0) {
                        dot.classList.add(ACTIVE_CLASS);
                    }

                    dot.addEventListener('click', () => siema.goTo(i));
                    dots.appendChild(dot);
                }
            }

            const portraits = this._siemaImagesPortrait;
            if (portraits) {
                resizeImages(portraits);
                window.addEventListener('resize', () => {
                    resizeImages(portraits);
                });
            }
        }
    },
};

export default siemaComponent;

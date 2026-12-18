export default {
    _accordianButtons: document.querySelectorAll<HTMLElement>("[data-button-accordian]"),
    _accordianTargets: document.querySelectorAll<HTMLElement>("[data-target-accordian]"),
    init(): void {
        if (this._accordianButtons && this._accordianTargets) {
            this._accordianButtons.forEach((element) => {
                element.addEventListener("click", () => {
                    const targetValue = element.getAttribute("data-button-accordian");
                    const toggleTarget = document.querySelector<HTMLElement>("[data-target-accordian='" + targetValue + "']");
                    const parent = toggleTarget?.parentNode;
                    const copyOfTarget = toggleTarget?.cloneNode(true);
                    if (!toggleTarget || !parent || !(copyOfTarget instanceof HTMLElement)) {
                        return;
                    }

                    copyOfTarget.setAttribute("style", "max-height:unset");
                    parent.appendChild(copyOfTarget);
                    const height = copyOfTarget.offsetHeight;
                    parent.removeChild(copyOfTarget);
                    if (toggleTarget.classList.contains("is-active")) {
                        toggleTarget.setAttribute("style", "max-height:0");
                        toggleTarget.classList.remove("is-active");
                        element.classList.remove("is-active");
                    } else {
                        toggleTarget.setAttribute("style", "max-height:" + height + "px");
                        toggleTarget.classList.add("is-active");
                        element.classList.add("is-active");
                    }
                });
            });
        }
    },
};

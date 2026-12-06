

import { EVENTS } from "../Events.js";

export class BrowserInterface {
    /**
     * Registers browser resize handling and emits the initial viewport size.
     * @param {object} bus - Event bus for viewport resize events.
     */
    constructor(bus) {
        this.bus = bus;
        this.handleResize = () => this.resize();

        window.addEventListener("resize", this.handleResize);

        this.resize();
    }

    /**
     * Emits a 16:9 viewport size constrained by the current browser window.
     * @returns {void}
     */
    resize() {
        const windowWidth = window.innerWidth;
        const windowHeight = window.innerHeight;

        let width = windowWidth;
        let height = width * 9 / 16;

        if (height > windowHeight) {
            height = windowHeight;
            width = height * 16 / 9;
        }

        this.bus.emit(EVENTS.WINDOW_RESIZED, {
            width,
            height,
        });
    }

    /**
     * Removes the browser resize listener registered by this interface.
     * @returns {void}
     */
    dispose() {
        window.removeEventListener("resize", this.handleResize);
    }
}
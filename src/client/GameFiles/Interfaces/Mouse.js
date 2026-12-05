import { EVENTS } from "../Events.js";

export class MouseInterface {
    /**
     * Registers pointer-lock, movement, and wheel handlers for the game canvas.
     * @param {object} eventBus - Event bus that receives mouse input.
     * @param {HTMLCanvasElement} canvas - Canvas that acquires pointer lock.
     */
    constructor(eventBus, canvas) {
        const isLocked = () => document.pointerLockElement === canvas;

        this.canvas = canvas;
        
        this.clickHandler = () => {
            if (!isLocked()) canvas.requestPointerLock();
        };

        this.pointerMoveHandler = (e) => {
            if (!isLocked()) return;
            eventBus.emit(EVENTS.MOUSE_MOVE, { dx: e.movementX, dy: e.movementY });
        };

        this.mouseMoveHandler = e => console.log("move, buttons =", e.buttons);
        this.wheelHandler = (e) => {
            e.preventDefault();
            eventBus.emit(EVENTS.MOUSE_WHEEL, { delta: e.deltaY });
        };

        canvas.addEventListener("click", this.clickHandler);
        document.addEventListener("pointermove", this.pointerMoveHandler);
        document.addEventListener("mousemove", this.mouseMoveHandler);
        canvas.addEventListener("wheel", this.wheelHandler, { passive: false });

    }

    /**
     * Removes pointer and wheel listeners registered by this interface.
     * @returns {void}
     */
    dispose() {
        this.canvas.removeEventListener("click", this.clickHandler);
        this.canvas.removeEventListener("wheel", this.wheelHandler);
        document.removeEventListener("pointermove", this.pointerMoveHandler);
        document.removeEventListener("mousemove", this.mouseMoveHandler);
    }
}

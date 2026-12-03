export class MouseInterface {
    constructor(eventBus, canvas) {
        const isLocked = () => document.pointerLockElement === canvas;

        this.canvas = canvas;
        
        this.clickHandler = () => {
            if (!isLocked()) canvas.requestPointerLock();
        };

        this.pointerMoveHandler = (e) => {
            if (!isLocked()) return;
            eventBus.emit("mouseMoved", { dx: e.movementX, dy: e.movementY });
        };

        this.mouseMoveHandler = e => console.log("move, buttons =", e.buttons);
        this.wheelHandler = (e) => {
            e.preventDefault();
            eventBus.emit("mouseWheel", { delta: e.deltaY });
        };

        canvas.addEventListener("click", this.clickHandler);
        document.addEventListener("pointermove", this.pointerMoveHandler);
        document.addEventListener("mousemove", this.mouseMoveHandler);
        canvas.addEventListener("wheel", this.wheelHandler, { passive: false });

    }

    dispose() {
        this.canvas.removeEventListener("click", this.clickHandler);
        this.canvas.removeEventListener("wheel", this.wheelHandler);
        document.removeEventListener("pointermove", this.pointerMoveHandler);
        document.removeEventListener("mousemove", this.mouseMoveHandler);
    }
}

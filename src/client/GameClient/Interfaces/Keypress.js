import { EVENTS } from "../Events.js";

export class KeypressInterface {
    /**
     * Registers keyboard and mouse button listeners for configured game actions.
     * @param {object} eventBus - Event bus that receives key-down and key-up actions.
     */
    constructor(eventBus) {
        this.keyBindings = {
            KeyW: "moveForward",
            KeyS: "moveBackward",
            KeyA: "moveLeft",
            KeyD: "moveRight",
            Space: "moveUp",
            ShiftLeft: "moveDown",
            ShiftRight: "moveDown",
            Equal: "audioMasterUp",
            Minus: "audioMasterDown",
            BracketRight: "audioMusicUp",
            BracketLeft: "audioMusicDown",
            Period: "audioSfxUp",
            Comma: "audioSfxDown",
            KeyM: "audioToggleMute",
            KeyP: "audioTogglePause",
            0: "fireCannon",
            KeyV: "switchVehicle",
        };

        this.downActionHandler = (event) => {
            const data = this.handleActionEvent(event);
            if (data) eventBus.emit(EVENTS.KEY_DOWN, data);
        };
        ["keydown", "mousedown"].forEach(type => {
            document.addEventListener(type, this.downActionHandler);
        });

        this.upActionHandler = (event) => {
            const data = this.handleActionEvent(event);
            if (data) eventBus.emit(EVENTS.KEY_UP, data);
        };
        ["keyup", "mouseup"].forEach(type => {
            document.addEventListener(type, this.upActionHandler);
        });
    }

    /**
     * Removes all keyboard and mouse button listeners registered by this interface.
     * @returns {void}
     */
    dispose() {
        ["keydown", "mousedown"].forEach(type => {
            document.removeEventListener(type, this.downActionHandler);
        });
        ["keyup", "mouseup"].forEach(type => {
            document.removeEventListener(type, this.upActionHandler);
        });
    }

    /**
     * Resolves a keyboard or mouse event to a configured game action.
     * @param {KeyboardEvent|MouseEvent} event - Browser input event.
     * @returns {{ timestamp: number, action: string }|null} Action data or null when unmapped.
     */
    handleActionEvent(event) {
        if (event.repeat) return null;
        // keyboard events have .code, mouse events have .button
        const action = this.keyBindings[event.code] ?? this.keyBindings[event.button];
        if (!action) return null;
        // New object per event: the buffer stores references
        return { timestamp: event.timeStamp, action };
    }
}
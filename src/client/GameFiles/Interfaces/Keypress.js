export class KeypressInterface {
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
            if (data) eventBus.emit("keyDown", data);
        };
        ["keydown", "mousedown"].forEach(type => {
            document.addEventListener(type, this.downActionHandler);
        });

        this.upActionHandler = (event) => {
            const data = this.handleActionEvent(event);
            if (data) eventBus.emit("keyUp", data);
        };
        ["keyup", "mouseup"].forEach(type => {
            document.addEventListener(type, this.upActionHandler);
        });
    }

    dispose() {
        ["keydown", "mousedown"].forEach(type => {
            document.removeEventListener(type, this.downActionHandler);
        });
        ["keyup", "mouseup"].forEach(type => {
            document.removeEventListener(type, this.upActionHandler);
        });
    }

    handleActionEvent(event) {
        if (event.repeat) return null;
        // keyboard events have .code, mouse events have .button
        const action = this.keyBindings[event.code] ?? this.keyBindings[event.button];
        if (!action) return null;
        // New object per event: the buffer stores references
        return { timestamp: event.timeStamp, action };
    }
}
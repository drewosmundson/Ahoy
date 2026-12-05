import { MOVEMENT_ACTIONS } from "../../../shared/lobby.events.js";
import { createBoatControlChange } from "./BoatControlSystem.js";

const INPUT_SEND_TICKS = 3;
const normalizeAngle = angle =>
    ((angle % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);

export class MultiplayerInputSystem {
    constructor(components, matchState) {
        this.matchState = matchState;
        this.held = new Set();
        this.seq = 0;
        this.fireSeq = 0;
        this.sendTick = 0;
    }

    update(dt, worldData, events) {
        for (const { action } of events.keyDown ?? []) {
            if (MOVEMENT_ACTIONS.includes(action)) this.held.add(action);
            if (action === "fireCannon") this.fireSeq += 1;
        }
        for (const { action } of events.keyUp ?? []) {
            this.held.delete(action);
        }

        const entity = this.matchState.localEntity;
        if (entity === undefined || this.matchState.status !== "running") return [];

        const cameraEntity = worldData.getFirstEntityWithComponent("CameraState");
        const camera = cameraEntity === undefined
            ? null
            : worldData.getComponent(cameraEntity, "CameraState");
        const input = {
            seq: ++this.seq,
            actions: [...this.held],
            aimYaw: normalizeAngle((camera?.yaw ?? 0) + Math.PI),
            aimPitch: Math.max(-Math.PI / 2, Math.min(Math.PI / 2, -(camera?.pitch ?? 0))),
            fireSeq: this.fireSeq,
        };
        this.sendTick = (this.sendTick + 1) % INPUT_SEND_TICKS;
        this.matchState.recordInput(input, this.sendTick === 0);

        const changes = [];
        const control = createBoatControlChange(worldData, entity, this.held);
        if (control) changes.push(control);
        const cannon = worldData.getComponent(entity, "Cannon");
        if (cannon) {
            changes.push({
                type: "updateEntityComponents",
                entity,
                components: {
                    Cannon: {
                        ...cannon,
                        aimYaw: input.aimYaw,
                        aimPitch: input.aimPitch,
                    },
                },
            });
        }
        return changes;
    }
}

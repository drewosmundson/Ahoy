// Systems/PlayerInputSystem.js
import { createBoatControlChange } from "./BoatControlSystem.js";

const MOVEMENT_ACTIONS = new Set([
    "moveForward",
    "moveBackward",
    "moveLeft",
    "moveRight",
]);

export class PlayerInputSystem {
    constructor() {
        this.held = new Set();
    }

    update(dt, worldData, events) {
        let dirty = false;
        for (const { action } of events.keyDown ?? []) {
            if (!MOVEMENT_ACTIONS.has(action)) continue;
            if (!this.held.has(action)) { this.held.add(action); dirty = true; }
        }
        for (const { action } of events.keyUp ?? []) {
            if (!MOVEMENT_ACTIONS.has(action)) continue;
            if (this.held.delete(action)) dirty = true;
        }

        // Heading changes every tick while turning, so velocity must be
        // recomputed every tick while any key is held (plus once on release to stop).
        if (!dirty && this.held.size === 0) return [];

        const activeEntity = [...worldData.getEntitiesWithComponentData("CameraState")]
            .map(([, camera]) => camera.targetEntity)
            .at(0);

        const changes = [];
        for (const [entity] of worldData.getEntitiesWithComponentData("Controlled")) {
            if (activeEntity !== undefined && entity !== activeEntity) continue;
            const change = createBoatControlChange(worldData, entity, this.held);
            if (change) changes.push(change);
        }
        return changes;
    }
}
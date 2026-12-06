// Systems/PlayerInputSystem.js
import { CONSTANTS } from "../Constants.js";
import { EVENTS } from "../Events.js";

const { MOVEMENT_ACTIONS, TURN_RATE } = CONSTANTS;

export class PlayerInputSystem {
    constructor() {
        this.held = new Set();
    }

    /**
     * Converts held movement keys into velocity changes for the active boat.
     * @param {number} dt - Elapsed simulation time in seconds (unused).
     * @param {object} worldData - Current entity and component data.
     * @param {object} events - Key presses and releases for this step.
     * @returns {Array<object>} ECS changes for the controlled boat.
     */
    update(dt, worldData, events) {
        let dirty = false;
        for (const { action } of events[EVENTS.KEY_DOWN] ?? []) {
            if (!MOVEMENT_ACTIONS.has(action)) continue;
            if (!this.held.has(action)) { this.held.add(action); dirty = true; }
        }
        for (const { action } of events[EVENTS.KEY_UP] ?? []) {
            if (!MOVEMENT_ACTIONS.has(action)) continue;
            if (this.held.delete(action)) dirty = true;
        }

        // Heading changes every tick while turning, so velocity must be
        // recomputed every tick while any key is held (plus once on release to stop).
        if (!dirty && this.held.size === 0) return [];

        const thrust = (this.held.has("moveForward") ? 1 : 0) - (this.held.has("moveBackward") ? 1 : 0);
        const turn   = (this.held.has("moveLeft")    ? 1 : 0) - (this.held.has("moveRight")    ? 1 : 0);
        const activeEntity = [...worldData.getEntitiesWithComponentData("CameraState")]
            .map(([, camera]) => camera.targetEntity)
            .at(0);

        const changes = [];
        for (const [entity, { speed }] of worldData.getEntitiesWithComponentData("Controlled")) {
            if (activeEntity !== undefined && entity !== activeEntity) continue;
            if (!worldData.hasComponent(entity, "Boat")) continue;
            const pos = worldData.getComponent(entity, "Position");
            if (!pos) continue;

            const s = thrust * speed;
            changes.push({
                type: "updateEntityComponents",
                entity,
                components: {
                    Velocity: {
                        x: Math.sin(pos.yaw) * s,
                        y: 0,
                        z: Math.cos(pos.yaw) * s,
                        yawRate: turn * TURN_RATE,
                    },
                },
            });
        }
        return changes;
    }
}
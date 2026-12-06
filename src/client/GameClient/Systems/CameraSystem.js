import { CONSTANTS } from "../Constants.js";
import { EVENTS } from "../Events.js";

const {
    LOOK_SENSITIVITY,
    MAX_DISTANCE,
    MAX_PITCH,
    MIN_DISTANCE,
    MIN_PITCH,
    ZOOM_SENSITIVITY,
} = CONSTANTS;

export class CameraSystem {
    /**
     * Applies mouse look and wheel zoom input to each camera state.
     * @param {number} dt - Elapsed simulation time in seconds (unused).
     * @param {object} worldData - Current entity and component data.
     * @param {object} events - Mouse movement and wheel events.
     * @returns {Array<object>} ECS changes for camera states.
     */
    update(dt, worldData, events) {
        let dYaw = 0, dPitch = 0, dZoom = 0;

        for (const { dx, dy } of events[EVENTS.MOUSE_MOVE] ?? []) {
            dYaw   -= dx * LOOK_SENSITIVITY;
            dPitch += dy * LOOK_SENSITIVITY;    // no 0.5 pitch factor
        }
        for (const { delta } of events[EVENTS.MOUSE_WHEEL] ?? []) {
            dZoom += delta * ZOOM_SENSITIVITY;  // proportional, not fixed steps
        }

        if (dYaw === 0 && dPitch === 0 && dZoom === 0) return [];

        const changes = [];
        for (const [entity, cam] of worldData.getEntitiesWithComponentData("CameraState")) {
            changes.push({
                type: "updateEntityComponents",
                entity,
                components: {
                    CameraState: {
                        ...cam,
                        yaw: cam.yaw + dYaw,
                        pitch: Math.max(MIN_PITCH, Math.min(MAX_PITCH, cam.pitch + dPitch)),
                        followDistance: Math.max(MIN_DISTANCE, Math.min(MAX_DISTANCE, cam.followDistance + dZoom)),
                    },
                },
            });
        }
        return changes;
    }
}
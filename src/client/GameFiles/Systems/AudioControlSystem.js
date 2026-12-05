import { CONSTANTS } from "../Constants.js";
import { EVENTS } from "../Events.js";

const { CONTROL_ACTIONS } = CONSTANTS;

export class AudioControlSystem {
    /**
     * Applies audio control key presses to the audio settings component.
     * @param {number} dt - Elapsed simulation time in seconds (unused).
     * @param {object} worldData - Current entity and component data.
     * @param {object} events - Input events for this simulation step.
     * @returns {Array<object>} ECS changes for audio settings.
     */
    update(dt, worldData, events) {
        const actions = events[EVENTS.KEY_DOWN] ?? [];
        if (actions.length === 0) return [];

        const entity = worldData.getFirstEntityWithComponent("AudioSettings");
        if (entity === undefined) return [];

        const settings = { ...worldData.getComponent(entity, "AudioSettings") };
        let changed = false;

        for (const { action } of actions) {
            const [volumeName, adjustment] = CONTROL_ACTIONS[action] ?? [];
            if (volumeName) {
                settings[volumeName] = Math.max(0, Math.min(1, settings[volumeName] + adjustment));
                changed = true;
            } else if (action === "audioToggleMute") {
                settings.muted = !settings.muted;
                changed = true;
            } else if (action === "audioTogglePause") {
                settings.paused = !settings.paused;
                changed = true;
            }
        }

        if (!changed) return [];

        return [{
            type: "updateEntityComponents",
            entity,
            components: { AudioSettings: settings },
        }];
    }
}

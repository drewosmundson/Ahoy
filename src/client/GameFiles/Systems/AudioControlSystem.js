const VOLUME_STEP = 0.1;
const CONTROL_ACTIONS = {
    audioMasterUp: ["masterVolume", VOLUME_STEP],
    audioMasterDown: ["masterVolume", -VOLUME_STEP],
    audioMusicUp: ["musicVolume", VOLUME_STEP],
    audioMusicDown: ["musicVolume", -VOLUME_STEP],
    audioSfxUp: ["sfxVolume", VOLUME_STEP],
    audioSfxDown: ["sfxVolume", -VOLUME_STEP],
};

export class AudioControlSystem {
    update(dt, worldData, events) {
        const actions = events.keyDown ?? [];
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

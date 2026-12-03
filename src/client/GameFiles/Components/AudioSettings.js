const clampVolume = (volume, name) => {
    if (!Number.isFinite(volume)) {
        throw new Error(`Invalid ${name}: ${volume}`);
    }

    return Math.max(0, Math.min(1, volume));
};

export class AudioSettings {
    static create({
        masterVolume = 1,
        musicVolume = 0.5,
        sfxVolume = 0.7,
        muted = false,
        paused = false,
    } = {}) {
        return {
            masterVolume: clampVolume(masterVolume, "master volume"),
            musicVolume: clampVolume(musicVolume, "music volume"),
            sfxVolume: clampVolume(sfxVolume, "sound effects volume"),
            muted: Boolean(muted),
            paused: Boolean(paused),
        };
    }
}

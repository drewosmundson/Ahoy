/**
 * Validates and clamps a volume value to the supported range.
 * @param {number} volume - Volume value to validate.
 * @param {string} name - Setting name used in validation errors.
 * @returns {number} Volume clamped to [0, 1].
 * @throws {Error} If the volume is not finite.
 */
const clampVolume = (volume, name) => {
    if (!Number.isFinite(volume)) {
        throw new Error(`Invalid ${name}: ${volume}`);
    }
    return Math.max(0, Math.min(1, volume));
};

export class AudioSettings {
    /**
     * Creates validated audio settings, clamping volume levels to [0, 1].
     * @param {object} [settings] - Initial volume, mute, and pause settings.
     * @returns {{ masterVolume: number, musicVolume: number, sfxVolume: number, muted: boolean, paused: boolean }}
     */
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

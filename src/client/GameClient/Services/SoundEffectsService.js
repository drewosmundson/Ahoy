
import * as THREE from "three";

export class SoundEffectService {
    constructor(graphicsContext) {
        this.graphicsContext = graphicsContext;
        this.listener = null;
        this.soundEffects = new Map();
        this.masterVolume = 1;
        this.sfxVolume = 0.7;
        this.muted = false;
        this.paused = false;
        this.pausedSounds = new Set();
        this.deferredSounds = new Set();
        this.disposed = false;
    }

    /**
     * Initializes audio playback and loads the looping ambient sound.
     * @param {object} worldData - Current entity and component data.
     * @returns {void}
     */
    start(worldData) {
        this.listener = this.graphicsContext.getAudioListener();
        this.updateSettings(worldData);
        this.resumeAudioContext();

        this.loadSoundEffect(
            "ambient",
            "/client/GameFiles/Resources/waves.mp3",
            { loop: true, volumeScale: 0.1 }
        ).then(() => this.playSound("ambient"))
            .catch(error => console.error('Failed to load sound effect "ambient":', error));
    }

    /**
     * Loads a non-positional sound effect and registers it for playback.
     * @param {string} name - Unique name used to play or stop the effect.
     * @param {string} path - URL of the audio resource.
     * @param {object} [options] - Loop and per-effect volume settings.
     * @returns {Promise<THREE.Audio>} Resolves when the sound is ready.
     * @throws {Error} If the service is unavailable or the name is already loaded.
     */
    loadSoundEffect(name, path, { loop = false, volumeScale = 1 } = {}) {
        this.assertCanLoad(name);
        return this.loadAudio(name, path, new THREE.Audio(this.listener), {
            loop,
            volumeScale,
        });
    }

    /**
     * Loads a sound attached to a Three.js object for distance-based playback.
     * @param {string} name - Unique name used to play or stop the effect.
     * @param {string} path - URL of the audio resource.
     * @param {THREE.Object3D} object - Object that owns the positional sound.
     * @param {object} [options] - Distance, rolloff, and volume settings.
     * @returns {Promise<THREE.PositionalAudio>} Resolves when the sound is ready.
     */
    loadPositionalSound(
        name,
        path,
        object,
        { refDistance = 20, rolloffFactor = 1, volumeScale = 1 } = {}
    ) {
        this.assertCanLoad(name);
        const audio = new THREE.PositionalAudio(this.listener);
        audio.setRefDistance(refDistance);
        audio.setRolloffFactor(rolloffFactor);
        object.add(audio);
        return this.loadAudio(name, path, audio, { loop: false, volumeScale });
    }

    /**
     * Checks that the service can register the requested sound effect.
     * @param {string} name - Name to validate.
     * @returns {void}
     * @throws {Error} If the service has not started, is disposed, or the name exists.
     */
    assertCanLoad(name) {
        if (!this.listener || this.disposed) {
            throw new Error("Sound effects service has not started or has been disposed");
        }
        if (this.soundEffects.has(name)) {
            throw new Error(`Sound effect already loaded: ${name}`);
        }
    }

    /**
     * Loads audio data and registers its playback and volume state.
     * @param {string} name - Unique sound effect name.
     * @param {string} path - URL of the audio resource.
     * @param {THREE.Audio} audio - Audio instance to populate.
     * @param {{ loop: boolean, volumeScale: number }} options - Playback settings.
     * @returns {Promise<THREE.Audio>} Resolves when the audio buffer is loaded.
     */
    loadAudio(name, path, audio, { loop, volumeScale }) {
        audio.setLoop(loop);
        const entry = {
            audio,
            loop,
            volumeScale,
            instances: new Map([[audio, 1]]),
        };
        this.soundEffects.set(name, entry);
        entry.ready = new Promise((resolve, reject) => {
            new THREE.AudioLoader().load(path, buffer => {
                if (this.disposed) {
                    reject(new Error(`Sound effects service disposed while loading "${name}"`));
                    return;
                }
                audio.setBuffer(buffer);
                this.applyVolumes(entry);
                resolve(audio);
            }, undefined, reject);
        });

        return entry.ready;
    }

    /**
     * Plays an effect, creating a separate instance when it is already playing.
     * @param {string} name - Name of the loaded sound effect.
     * @param {number} [volumeScale=1] - Per-play volume multiplier.
     * @returns {Promise<THREE.Audio>} Resolves with the playing audio instance.
     * @throws {Error} If no effect with the given name exists.
     */
    playSound(name, volumeScale = 1) {
        const entry = this.soundEffects.get(name);
        if (!entry) throw new Error(`Sound effect not found: ${name}`);

        return entry.ready.then(() => {
            let audio = entry.audio;
            if (audio.isPlaying) {
                const parent = audio.parent;
                audio = audio.clone();
                parent?.add(audio);
                entry.instances.set(audio, volumeScale);
                audio.onEnded = () => {
                    audio.parent?.remove(audio);
                    entry.instances.delete(audio);
                };
            } else {
                entry.instances.set(audio, volumeScale);
            }

            this.applyVolume(entry, audio, volumeScale);
            if (this.paused) this.deferredSounds.add(audio);
            else audio.play();
            return audio;
        });
    }

    /**
     * Stops all active instances of a named sound effect.
     * @param {string} name - Name of the loaded sound effect.
     * @returns {void}
     */
    stopSound(name) {
        const entry = this.soundEffects.get(name);
        if (!entry) return;

        for (const audio of entry.instances.keys()) {
            if (audio.isPlaying) audio.stop();
            this.pausedSounds.delete(audio);
            this.deferredSounds.delete(audio);
            if (audio !== entry.audio) {
                audio.parent?.remove(audio);
                entry.instances.delete(audio);
            }
        }
    }

    /**
     * Synchronizes sound volumes and pause state with world audio settings.
     * @param {object} worldData - Current entity and component data.
     * @returns {void}
     */
    update(worldData) {
        this.updateSettings(worldData);
        for (const entry of this.soundEffects.values()) this.applyVolumes(entry);
    }

    /**
     * Reads audio settings from the world and applies pause-state changes.
     * @param {object} worldData - Current entity and component data.
     * @returns {void}
     */
    updateSettings(worldData) {
        const entity = worldData.getFirstEntityWithComponent("AudioSettings");
        if (entity === undefined) return;

        const settings = worldData.getComponent(entity, "AudioSettings");
        this.masterVolume = settings.masterVolume;
        this.sfxVolume = settings.sfxVolume;
        this.muted = settings.muted;

        if (settings.paused !== this.paused) {
            if (settings.paused) this.pauseAll();
            else this.resumeAll();
        }
    }

    /**
     * Applies the current global and per-effect levels to every instance.
     * @param {object} entry - Registered sound effect state.
     * @returns {void}
     */
    applyVolumes(entry) {
        for (const [audio, instanceScale] of entry.instances) {
            this.applyVolume(entry, audio, instanceScale);
        }
    }

    /**
     * Sets an instance's effective volume from global and local multipliers.
     * @param {object} entry - Registered sound effect state.
     * @param {THREE.Audio} audio - Audio instance to update.
     * @param {number} instanceScale - Per-play volume multiplier.
     * @returns {void}
     */
    applyVolume(entry, audio, instanceScale) {
        audio.setVolume(
            (this.muted ? 0 : this.masterVolume * this.sfxVolume) *
            entry.volumeScale *
            instanceScale
        );
    }

    /**
     * Pauses all playing effects and records them for later resumption.
     * @returns {void}
     */
    pauseAll() {
        this.paused = true;
        for (const entry of this.soundEffects.values()) {
            for (const audio of entry.instances.keys()) {
                if (audio.isPlaying) {
                    audio.pause();
                    this.pausedSounds.add(audio);
                }
            }
        }
    }

    /**
     * Resumes effects paused or deferred by this service.
     * @returns {void}
     */
    resumeAll() {
        this.paused = false;
        this.resumeAudioContext();
        for (const audio of this.pausedSounds) {
            audio.play();
        }
        this.pausedSounds.clear();
        for (const audio of this.deferredSounds) {
            audio.play();
        }
        this.deferredSounds.clear();
    }

    /**
     * Resumes the browser audio context if it is suspended.
     * @returns {void}
     */
    resumeAudioContext() {
        this.listener.context.resume().catch(error => {
            console.error("Failed to resume the audio context:", error);
        });
    }

    /**
     * Stops playback and releases all sound instances and service state.
     * @returns {void}
     */
    dispose() {
        this.disposed = true;
        for (const entry of this.soundEffects.values()) {
            for (const audio of entry.instances.keys()) {
                if (audio.isPlaying) audio.stop();
                audio.parent?.remove(audio);
            }
            entry.instances.clear();
        }
        this.pausedSounds.clear();
        this.deferredSounds.clear();
        this.soundEffects.clear();
    }
}
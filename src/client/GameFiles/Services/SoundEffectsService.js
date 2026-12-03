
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

    loadSoundEffect(name, path, { loop = false, volumeScale = 1 } = {}) {
        this.assertCanLoad(name);
        return this.loadAudio(name, path, new THREE.Audio(this.listener), {
            loop,
            volumeScale,
        });
    }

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

    assertCanLoad(name) {
        if (!this.listener || this.disposed) {
            throw new Error("Sound effects service has not started or has been disposed");
        }
        if (this.soundEffects.has(name)) {
            throw new Error(`Sound effect already loaded: ${name}`);
        }
    }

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

    update(worldData) {
        this.updateSettings(worldData);
        for (const entry of this.soundEffects.values()) this.applyVolumes(entry);
    }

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

    applyVolumes(entry) {
        for (const [audio, instanceScale] of entry.instances) {
            this.applyVolume(entry, audio, instanceScale);
        }
    }

    applyVolume(entry, audio, instanceScale) {
        audio.setVolume(
            (this.muted ? 0 : this.masterVolume * this.sfxVolume) *
            entry.volumeScale *
            instanceScale
        );
    }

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

    resumeAudioContext() {
        this.listener.context.resume().catch(error => {
            console.error("Failed to resume the audio context:", error);
        });
    }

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
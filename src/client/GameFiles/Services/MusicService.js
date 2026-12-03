





import * as THREE from "three";

const MUSIC_TRACKS = [
    {
        name: "mainTheme",
        path: "/client/GameFiles/Resources/Lost_Sheep_Compressed.mp3",
        volumeScale: 0.1,
    },
];

export class MusicService {
    constructor(graphicsContext) {
        this.graphicsContext = graphicsContext;
        this.listener = null;
        this.backgroundMusic = new Map();
        this.currentMusic = null;
        this.masterVolume = 1;
        this.musicVolume = 0.5;
        this.muted = false;
        this.paused = false;
        this.disposed = false;
    }

    start(worldData) {
        this.listener = this.graphicsContext.getAudioListener();
        this.updateSettings(worldData);
        this.resumeAudioContext();

        for (const track of MUSIC_TRACKS) {
            this.loadBackgroundMusic(track.name, track.path, track.volumeScale)
                .then(() => this.playMusic(track.name))
                .catch(error => console.error(`Failed to load music "${track.name}":`, error));
        }
    }

    loadBackgroundMusic(name, path, volumeScale = 1) {
        if (!this.listener || this.disposed) {
            throw new Error("Music service has not started or has been disposed");
        }
        if (this.backgroundMusic.has(name)) {
            throw new Error(`Music already loaded: ${name}`);
        }

        const audio = new THREE.Audio(this.listener);
        audio.setLoop(true);
        const track = { audio, volumeScale, fade: 1, transition: null, pausedByService: false };
        this.backgroundMusic.set(name, track);

        track.ready = new Promise((resolve, reject) => {
            new THREE.AudioLoader().load(path, buffer => {
                if (this.disposed) {
                    reject(new Error(`Music service disposed while loading "${name}"`));
                    return;
                }
                audio.setBuffer(buffer);
                this.applyVolume(track);
                resolve(audio);
            }, undefined, reject);
        });

        return track.ready;
    }

    playMusic(name, fadeTime = 1) {
        const track = this.backgroundMusic.get(name);
        if (!track) throw new Error(`Music not found: ${name}`);

        return track.ready.then(() => {
            if (this.currentMusic === track && (track.audio.isPlaying || this.paused)) return;

            const now = performance.now();
            if (this.currentMusic && this.currentMusic !== track) {
                this.transition(this.currentMusic, 0, fadeTime, now);
            }

            this.currentMusic = track;
            if (this.paused) {
                track.fade = 0;
                track.transition = { from: 0, to: 1, startedAt: now, duration: fadeTime * 1000 };
                track.pausedByService = true;
                return;
            }

            if (!track.audio.isPlaying) {
                track.fade = 0;
                this.applyVolume(track);
            }
            if (!track.audio.isPlaying) track.audio.play();
            this.transition(track, 1, fadeTime, now);
        });
    }

    transition(track, target, duration, startedAt = performance.now()) {
        if (duration <= 0) {
            track.fade = target;
            track.transition = null;
            if (target === 0 && track.audio.isPlaying) track.audio.stop();
            return;
        }

        track.transition = {
            from: track.fade,
            to: target,
            startedAt,
            duration: duration * 1000,
        };
    }

    update(worldData) {
        this.updateSettings(worldData);
        const now = performance.now();

        for (const track of this.backgroundMusic.values()) {
            const transition = track.transition;
            if (transition) {
                const progress = Math.min(1, (now - transition.startedAt) / transition.duration);
                track.fade = transition.from + (transition.to - transition.from) * progress;
                if (progress === 1) {
                    track.fade = transition.to;
                    track.transition = null;
                    if (track.fade === 0 && track.audio.isPlaying) track.audio.stop();
                }
            }
            this.applyVolume(track);
        }
    }

    updateSettings(worldData) {
        const entity = worldData.getFirstEntityWithComponent("AudioSettings");
        if (entity === undefined) return;

        const settings = worldData.getComponent(entity, "AudioSettings");
        this.masterVolume = settings.masterVolume;
        this.musicVolume = settings.musicVolume;
        this.muted = settings.muted;

        if (settings.paused !== this.paused) {
            if (settings.paused) this.pauseAll();
            else this.resumeAll();
        }
    }

    applyVolume(track) {
        track.audio.setVolume(
            (this.muted ? 0 : this.masterVolume * this.musicVolume) *
            track.volumeScale *
            track.fade
        );
    }

    resumeAudioContext() {
        this.listener.context.resume().catch(error => {
            console.error("Failed to resume the audio context:", error);
        });
    }

    pauseAll() {
        this.paused = true;
        for (const track of this.backgroundMusic.values()) {
            if (track.audio.isPlaying) {
                track.audio.pause();
                track.pausedByService = true;
            }
        }
    }

    resumeAll() {
        this.paused = false;
        this.resumeAudioContext();
        for (const track of this.backgroundMusic.values()) {
            if (track.pausedByService) {
                track.audio.play();
                track.pausedByService = false;
            }
        }
    }

    stopMusic() {
        for (const track of this.backgroundMusic.values()) {
            if (track.audio.isPlaying) track.audio.stop();
            track.fade = 0;
            track.transition = null;
            track.pausedByService = false;
        }
        this.currentMusic = null;
    }

    dispose() {
        this.disposed = true;
        this.stopMusic();
        this.backgroundMusic.clear();
    }
}

import { SceneManager } from "./ThreeScene.js";
import { CameraManager } from "./ThreeCamera.js";
import { RenderManager } from "./ThreeRenderer.js";
import * as THREE from "three";

const ASPECT_RATIO = 16 / 9;


// TODO MAKE AUDIO LISTENER ITS OWN CLASS


export class GraphicsContext {
    constructor(canvas) {
        this.sceneManager = new SceneManager(canvas);
        this.cameraManager = new CameraManager(canvas);
        this.renderManager = new RenderManager(canvas);
        this._audioListener = null;

        window.addEventListener("resize", this.resize);
        this.resize();
    }

    resize = () => {
        const { innerWidth, innerHeight } = window;

        let width = innerWidth;
        let height = width / ASPECT_RATIO;

        if (height > innerHeight) {
            height = innerHeight;
            width = height * ASPECT_RATIO;
        }

        this.cameraManager.resize(width, height);
        this.renderManager.resize(width, height);
    };

    get scene() {
        return this.sceneManager.scene
    }

    get camera() {
        return this.cameraManager.camera
    }

    getAudioListener() {
        if (!this._audioListener) {
            this._audioListener = new THREE.AudioListener();
            this.camera.add(this._audioListener);
        }
        return this._audioListener;
    }

    draw() {
        this.renderManager.draw(this.scene, this.camera);
    }

    setAnimationLoop(callback) {
        this.renderManager.setAnimationLoop(callback);
    }

    dispose() {
        window.removeEventListener("resize", this.resize);

        this.renderManager.dispose();
        if (this._audioListener) {
            this.camera.remove(this._audioListener);
            if (this._audioListener.context.state !== "closed") {
                this._audioListener.context.close().catch(error => {
                    console.error("Failed to close the audio context:", error);
                });
            }
            this._audioListener = null;
        }
        this.cameraManager.dispose();
        this.sceneManager.dispose?.();
    }
}


import { SceneManager } from "./ThreeScene.js";
import { CameraManager } from "./ThreeCamera.js";
import { RenderManager } from "./ThreeRenderer.js";

const ASPECT_RATIO = 16 / 9;

export class GraphicsContext {
    constructor(canvas) {
        this.sceneManager = new SceneManager(canvas);
        this.cameraManager = new CameraManager(canvas);
        this.renderManager = new RenderManager(canvas);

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
        return this.sceneManager.get();
    }

    get camera() {
        return this.cameraManager.get();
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
        this.cameraManager.dispose();
        this.sceneManager.dispose?.();
    }
}

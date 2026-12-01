
import * as THREE from "three";

export class RenderManager {
    constructor(canvas) {
        this.canvas = canvas;

        this.renderer = new THREE.WebGLRenderer({
            canvas: this.canvas,
            antialias: true
        });

        this.renderer.setPixelRatio(window.devicePixelRatio);
    }

    resize(width, height) {
        this.canvas.style.width = `${width}px`;
        this.canvas.style.height = `${height}px`;

        this.renderer.setSize(width, height, false);
    }

    draw(scene, camera) {
        this.renderer.render(scene, camera);
    }

    setAnimationLoop(callback) {
        this.renderer.setAnimationLoop(callback);
    }

    dispose() {
        this.renderer.setAnimationLoop(null);
        this.renderer.dispose();
    }
}

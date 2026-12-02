import * as THREE from "three";

const AMBIENT_LIGHT_CONFIG = {
    color: 0xffffff,
    intensity: 1.2,
};

const SUNLIGHT_CONFIG = {
    color: 0xffffff,
    intensity: 2,
    position: [-50, 100, -50],
};

export class LightingService {
    constructor(graphicsContext) {
        this.scene = graphicsContext.scene;
        this.ambientLight = new THREE.AmbientLight(
            AMBIENT_LIGHT_CONFIG.color,
            AMBIENT_LIGHT_CONFIG.intensity
        );
        this.sunlight = new THREE.DirectionalLight(
            SUNLIGHT_CONFIG.color,
            SUNLIGHT_CONFIG.intensity
        );
        this.sunlight.position.set(...SUNLIGHT_CONFIG.position);
    }

    start() {
        this.scene.add(this.ambientLight, this.sunlight);
    }

    dispose() {
        this.scene.remove(this.ambientLight, this.sunlight);
    }
}

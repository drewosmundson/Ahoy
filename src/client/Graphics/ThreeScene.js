
import * as THREE from "three";

const SCENE_CONFIG = {
    background: 0x87CEEB,
    ambientLight: {
        color: 0xffffff,
        intensity: 2
    },
    directionalLight: {
        color: 0xffffff,
        intensity: 2,
        position: [10, 20, 10]
    }
};

export class SceneManager {
    constructor() {
        this.scene = new THREE.Scene();
        this.scene.background = new THREE.Color(SCENE_CONFIG.background);

        this.addLights();
    }

    addLights() {
        const { ambientLight, directionalLight } = SCENE_CONFIG;

        this.scene.add(
            new THREE.AmbientLight(
                ambientLight.color,
                ambientLight.intensity
            )
        );

        const light = new THREE.DirectionalLight(
            directionalLight.color,
            directionalLight.intensity
        );

        light.position.set(...directionalLight.position);

        this.scene.add(light);
    }
}

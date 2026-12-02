
import * as THREE from "three";

const CAMERA_CONFIG = {
    fov: 75,
    near: 0.1,
    far: 1000,
    aspectRatio: 16/9,
    position: [0, 5, 10]
};

export class CameraManager {
    constructor() {
        this.camera = new THREE.PerspectiveCamera(
            CAMERA_CONFIG.fov,
            CAMERA_CONFIG.aspectRatio,
            CAMERA_CONFIG.near,
            CAMERA_CONFIG.far
        );

        this.camera.position.set(...CAMERA_CONFIG.position);
    }

    resize(width, height) {
        this.camera.aspect = width / height;
        this.camera.updateProjectionMatrix();
    }
}

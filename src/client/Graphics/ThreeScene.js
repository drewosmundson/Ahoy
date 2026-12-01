
import * as THREE from "three";


const SCENE_CONFIG = {
    background: 0x87CEEB,
}


export class SceneManager {
    constructor() {
        this.scene = new THREE.Scene();
        this.scene.background = new THREE.Color(SCENE_CONFIG.background);
    }
}

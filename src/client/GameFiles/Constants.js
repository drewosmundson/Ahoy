import * as THREE from "three";





export const CONSTANTS = {





    //landscape
    DEFAULT_WATER_CONFIG: {
        waterLevel: 39.5,
        waveAmplitude: 0.5,
        waveFrequency: 0.1,
        waveTimeScale: 0.0002,
    },

    ZERO_VELOCITY: { x: 0, y: 0, z: 0 },


    // Lighting
    AMBIENT_LIGHT_CONFIG = {
        color: 0xffffff,
        intensity: 1.2,
    };

    SUNLIGHT_CONFIG = {
        color: 0xffffff,
        intensity: 2,
        position: [-50, 100, -50],
    };
}








export const 

export const ;

export const 

export const 

export const TURN_RATE = 1.2;
export const MOVEMENT_ACTIONS = new Set([
    "moveForward",
    "moveBackward",
    "moveLeft",
    "moveRight",
]);

export const VOLUME_STEP = 0.1;
export const CONTROL_ACTIONS = {
    audioMasterUp: ["masterVolume", VOLUME_STEP],
    audioMasterDown: ["masterVolume", -VOLUME_STEP],
    audioMusicUp: ["musicVolume", VOLUME_STEP],
    audioMusicDown: ["musicVolume", -VOLUME_STEP],
    audioSfxUp: ["sfxVolume", VOLUME_STEP],
    audioSfxDown: ["sfxVolume", -VOLUME_STEP],
};

export const LOOK_SENSITIVITY = 0.0025;
export const ZOOM_SENSITIVITY = 0.01;
export const MIN_DISTANCE = 2;
export const MAX_DISTANCE = 50;
export const MIN_PITCH = -0.2;
export const MAX_PITCH = Math.PI / 2 - 0.05;

export const CAMERA_HEIGHT_OFFSET = 5;

export const FLIGHT_ACTIONS = new Set([
    "moveLeft",
    "moveRight",
    "moveUp",
    "moveDown",
]);

export const UP_AXIS = new THREE.Vector3(0, 1, 0);

export const MUSIC_TRACKS = [
    {
        name: "mainTheme",
        path: "/client/GameFiles/Resources/Lost_Sheep_Compressed.mp3",
        volumeScale: 0.1,
    },
];

export const WATER_MATERIAL_CONFIG = {
    color: 0x168aad,
    roughness: 0.25,
    metalness: 0.05,
    transparent: true,
    opacity: 0.82,
    side: THREE.DoubleSide,
};

export const PRESET_VALUES = {
    scale: 0.015,
    octaves: 4,
    persistence: 0.5,
    lacunarity: 2,
    falloff: true,           // Keep island falloff for center
    falloffStrength: 4,
    falloffScale: 0.9,
    inversefalloffStrength: 3,
    inversefalloffScale: 0.8,
    inverseFalloff: false,

    mountainBarrier: true,
    barrierWidth: 0.1,        // Width of barrier as fraction of map size (0.15 = 15%)
    barrierHeight: 0.6,        // Height of barrier (0-1)
    barrierFalloff: 0.5,       // How sharply barrier falls off inward
    barrierNoise: true,        // Add noise to barrier for natural look
    barrierNoiseScale: 0.04    // Scale of noise applied to barrier
};

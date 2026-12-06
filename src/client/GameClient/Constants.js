import * as THREE from "three";

export const CONSTANTS = {
    // Landscape
    DEFAULT_WATER_CONFIG: {
        waterLevel: 39.5,
        waveAmplitude: 0.5,
        waveFrequency: 0.1,
        waveTimeScale: 0.0002,
    },

    // Lighting
    AMBIENT_LIGHT_CONFIG: {
        color: 0xffffff,
        intensity: 1.2,
    },

    SUNLIGHT_CONFIG: {
        color: 0xffffff,
        intensity: 2,
        position: [-50, 100, -50],
    },

    ZERO_VELOCITY: { x: 0, y: 0, z: 0 },
    MOVEMENT_ACTIONS: new Set([
        "moveForward",
        "moveBackward",
        "moveLeft",
        "moveRight",
    ]),
    TURN_RATE: 1.2,
    VOLUME_STEP: 0.1,
    CONTROL_ACTIONS: {
        audioMasterUp: ["masterVolume", 0.1],
        audioMasterDown: ["masterVolume", -0.1],
        audioMusicUp: ["musicVolume", 0.1],
        audioMusicDown: ["musicVolume", -0.1],
        audioSfxUp: ["sfxVolume", 0.1],
        audioSfxDown: ["sfxVolume", -0.1],
    },
    LOOK_SENSITIVITY: 0.0025,
    ZOOM_SENSITIVITY: 0.01,
    MIN_DISTANCE: 2,
    MAX_DISTANCE: 50,
    MIN_PITCH: -0.2,
    MAX_PITCH: Math.PI / 2 - 0.05,
    CAMERA_HEIGHT_OFFSET: 5,
    FLIGHT_ACTIONS: new Set([
        "moveLeft",
        "moveRight",
        "moveUp",
        "moveDown",
    ]),
    UP_AXIS: new THREE.Vector3(0, 1, 0),
    MUSIC_TRACKS: [
        {
            name: "mainTheme",
            path: "/client/GameFiles/Resources/Lost_Sheep_Compressed.mp3",
            volumeScale: 0.1,
        },
    ],
    WATER_MATERIAL_CONFIG: {
        color: 0x168aad,
        roughness: 0.25,
        metalness: 0.05,
        transparent: true,
        opacity: 0.82,
        side: THREE.DoubleSide,
    },
    PRESET_VALUES: {
        scale: 0.015,
        octaves: 4,
        persistence: 0.5,
        lacunarity: 2,
        falloff: true,
        falloffStrength: 4,
        falloffScale: 0.9,
        inversefalloffStrength: 3,
        inversefalloffScale: 0.8,
        inverseFalloff: false,
        mountainBarrier: true,
        barrierWidth: 0.1,
        barrierHeight: 0.6,
        barrierFalloff: 0.5,
        barrierNoise: true,
        barrierNoiseScale: 0.04,
    },
};

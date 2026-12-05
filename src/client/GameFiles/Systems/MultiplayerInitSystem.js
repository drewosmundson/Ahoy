export class MultiplayerInitSystem {
    constructor(components) {
        this.components = components;
    }

    start() {
        return [
            {
                type: "newEntity",
                components: {
                    Heightmap: this.components.Heightmap.create(),
                    Water: this.components.Water.create(),
                    AudioSettings: this.components.AudioSettings.create(),
                },
            },
            {
                type: "newEntity",
                components: {
                    CameraState: this.components.CameraState.create({
                        followDistance: 12,
                        yaw: Math.PI,
                        pitch: 0.4,
                    }),
                },
            },
        ];
    }
}

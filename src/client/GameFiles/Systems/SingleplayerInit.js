
export class SingleplayerInit {
    constructor(components) {
        this.entities = [
            { 
                Heightmap: components.Heightmap.create({}),
                Water: components.Water.create(),
                AudioSettings: components.AudioSettings.create(),
            },
            {
                CameraState: components.CameraState.create({
                    targetEntity: 2,
                    followDistance: 12,
                    yaw: Math.PI,
                    pitch: 0.4,
                }),
            },
            {   
                Boat:     components.Boat.create({}),
                Position: components.Position.create({y: 40,}),
                Velocity: components.Velocity.create({ x: 2 }),
                Controlled: components.Controlled.create({ speed: 10 }),
                Cannon: components.Cannon.create(),
            },
            {
                Plane: components.Plane.create(),
                Position: components.Position.create({ x: 8, y: 50 }),
                Velocity: components.Velocity.create({ z: 52 }),
                Controlled: components.Controlled.create({ speed: 0 }),
                Cannon: components.Cannon.create({
                    barrelHeight: 0.2,
                    muzzleDistance: 1,
                }),
            },
        ]
    }


    start(lobbyData) {
        return this.entities.map(components => ({
            type: "newEntity",
            components,
        }));
    }
}
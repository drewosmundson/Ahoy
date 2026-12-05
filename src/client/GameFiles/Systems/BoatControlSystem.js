const TURN_RATE = 1.2;

export class BoatControlSystem {
    update(dt, worldData, events) {
        if (!(events.controls instanceof Map)) return [];

        const changes = [];
        for (const [entity, actions] of events.controls) {
            const change = createBoatControlChange(worldData, entity, actions);
            if (change) changes.push(change);
        }
        return changes;
    }
}

export function createBoatControlChange(worldData, entity, actions) {
    if (!worldData.hasComponent(entity, "Controlled") || !worldData.hasComponent(entity, "Boat")) {
        return null;
    }

    const position = worldData.getComponent(entity, "Position");
    if (!position) return null;

    const held = actions instanceof Set ? actions : new Set(actions);
    const thrust = Number(held.has("moveForward")) - Number(held.has("moveBackward"));
    const turn = Number(held.has("moveLeft")) - Number(held.has("moveRight"));
    const speed = worldData.getComponent(entity, "Controlled").speed;

    return {
        type: "updateEntityComponents",
        entity,
        components: {
            Velocity: {
                x: Math.sin(position.yaw) * thrust * speed,
                y: 0,
                z: Math.cos(position.yaw) * thrust * speed,
                yawRate: turn * TURN_RATE,
            },
        },
    };
}

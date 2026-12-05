
export class MovementSystem {
    /**
     * Advances positioned entities using their linear and angular velocities.
     * @param {number} dt - Elapsed simulation time in seconds.
     * @param {object} worldData - Current entity and component data.
     * @param {object} events - Input events for this simulation step.
     * @returns {Array<object>} ECS component changes to apply.
     * @throws {Error} If the time step or movement inputs are not finite.
     */
    update(dt, worldData, events) {
        const changes = [];

        if (!Number.isFinite(dt)) {
            throw new Error(`MovementSystem received invalid dt: ${dt}`);
        }

        for (const [entity, velocity] of
            worldData.getEntitiesWithComponentData("Velocity")) {

            if (!worldData.hasComponent(entity, "Position")) continue;

            const position = worldData.getComponent(entity, "Position");

            const inputs = {
                dt,
                posX: position.x,
                posY: position.y,
                posZ: position.z,
                posYaw: position.yaw,
                velX: velocity.x,
                velY: velocity.y,
                velZ: velocity.z,
                yawRate: velocity.yawRate ?? 0,
                pitchRate: velocity.pitchRate ?? 0,
                rollRate: velocity.rollRate ?? 0,
            };

            for (const [key, value] of Object.entries(inputs)) {
                if (!Number.isFinite(value)) {
                    throw new Error(
                        `Invalid movement input for entity ${entity}: ${key}=${value}`
                    );
                }
            }

            const nextPosition = {
                ...position,
                x: position.x + velocity.x * dt,
                y: position.y + velocity.y * dt,
                z: position.z + velocity.z * dt,
                yaw: position.yaw + (velocity.yawRate ?? 0) * dt,
                pitch: position.pitch + (velocity.pitchRate ?? 0) * dt,
                roll: position.roll + (velocity.rollRate ?? 0) * dt,
            };

            changes.push({
                type: "updateEntityComponents",
                entity,
                components: {
                    Position: nextPosition,
                },
            });
        }

        return changes;
    }
}

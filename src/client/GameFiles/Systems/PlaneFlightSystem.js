const FLIGHT_ACTIONS = new Set([
    "moveLeft",
    "moveRight",
    "moveUp",
    "moveDown",
]);

const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
const angleDifference = (from, to) =>
    ((to - from + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI;

export class PlaneFlightSystem {
    constructor() {
        this.held = new Set();
    }

    update(dt, worldData, events) {
        if (!Number.isFinite(dt) || dt < 0) {
            throw new Error(`PlaneFlightSystem received invalid dt: ${dt}`);
        }

        for (const { action } of events.keyDown ?? []) {
            if (FLIGHT_ACTIONS.has(action)) this.held.add(action);
        }
        for (const { action } of events.keyUp ?? []) {
            this.held.delete(action);
        }

        const cameraByTarget = new Map(
            [...worldData.getEntitiesWithComponentData("CameraState")]
                .map(([, camera]) => [camera.targetEntity, camera])
        );
        const changes = [];

        for (const [entity, plane] of worldData.getEntitiesWithComponentData("Plane")) {
            const position = worldData.getComponent(entity, "Position");
            const velocity = worldData.getComponent(entity, "Velocity");
            if (!position || !velocity) continue;

            const camera = cameraByTarget.get(entity);
            const isPiloted = camera !== undefined;
            const throttleInput = isPiloted
                ? Number(this.held.has("moveUp")) - Number(this.held.has("moveDown"))
                : 0;
            const rollInput = isPiloted
                ? Number(this.held.has("moveLeft")) - Number(this.held.has("moveRight"))
                : 0;

            const throttle = clamp(
                plane.throttle + throttleInput * plane.throttleRate * dt,
                0,
                1
            );
            const airspeed = throttle * plane.maxAirspeed;
            const targetYaw = camera ? camera.yaw + Math.PI : position.yaw;
            const targetPitch = camera ? -camera.pitch : position.pitch;

            let rollRate = rollInput * plane.rollRate;
            if (
                (position.roll >= plane.maxBank && rollRate > 0) ||
                (position.roll <= -plane.maxBank && rollRate < 0)
            ) {
                rollRate = 0;
            }

            const pitchRate = isPiloted && dt > 0
                ? (targetPitch - position.pitch) / dt
                : 0;
            const yawRate = isPiloted && dt > 0
                ? angleDifference(position.yaw, targetYaw) / dt
                : 0;
            const horizontalAirspeed = airspeed * Math.cos(targetPitch);

            changes.push({
                type: "updateEntityComponents",
                entity,
                components: {
                    Plane: { ...plane, throttle, airspeed },
                    Velocity: {
                        ...velocity,
                        x: Math.sin(targetYaw) * horizontalAirspeed,
                        y: airspeed * Math.sin(targetPitch),
                        z: Math.cos(targetYaw) * horizontalAirspeed,
                        yawRate,
                        pitchRate,
                        rollRate,
                    },
                },
            });
        }

        return changes;
    }
}

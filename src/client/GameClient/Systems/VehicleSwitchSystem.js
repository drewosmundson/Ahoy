import { EVENTS } from "../Events.js";

export class VehicleSwitchSystem {
    /**
     * Switches the active camera target to the next controllable vehicle.
     * @param {number} dt - Elapsed simulation time in seconds (unused).
     * @param {object} worldData - Current entity and component data.
     * @param {object} events - Input events for this simulation step.
     * @returns {Array<object>} ECS changes for the camera, or an empty array.
     */
    update(dt, worldData, events) {
        if (!(events[EVENTS.KEY_DOWN] ?? []).some(({ action }) => action === "switchVehicle")) {
            return [];
        }

        const cameraEntity = worldData.getFirstEntityWithComponent("CameraState");
        if (cameraEntity === undefined) return [];

        const camera = worldData.getComponent(cameraEntity, "CameraState");
        const vehicles = [...worldData.getEntitiesWithComponentData("Controlled")]
            .map(([entity]) => entity)
            .filter(entity =>
                worldData.hasComponent(entity, "Boat") ||
                worldData.hasComponent(entity, "Plane")
            );
        if (vehicles.length < 2) return [];

        const currentIndex = vehicles.indexOf(camera.targetEntity);
        const nextVehicle = vehicles[(currentIndex + 1) % vehicles.length];

        return [{
            type: "updateEntityComponents",
            entity: cameraEntity,
            components: {
                CameraState: { ...camera, targetEntity: nextVehicle },
            },
        }];
    }
}

export class VehicleSwitchSystem {
    update(dt, worldData, events) {
        if (!(events.keyDown ?? []).some(({ action }) => action === "switchVehicle")) {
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

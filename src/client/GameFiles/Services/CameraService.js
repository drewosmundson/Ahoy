
const CAMERA_HEIGHT_OFFSET = 5;

export class CameraService {
    constructor(graphics) {
        this.graphics = graphics;
    }

    update(worldData) {
        for (const [, cameraState] of worldData.getEntitiesWithComponentData("CameraState")) {
            const target = cameraState.targetEntity;

            if (!worldData.hasComponent(target, "Position")) {
                return;
            }

            const position = worldData.getComponent(target, "Position");

            this.updateCamera(position, cameraState);
            return;
        }
    }

    updateCamera(target, cameraState) {
        const { yaw, pitch, followDistance } = cameraState;
        const horizontalDistance = Math.cos(pitch) * followDistance;

        const camera = this.graphics.camera;

        camera.position.set(
            target.x + Math.sin(yaw) * horizontalDistance,
            target.y + Math.sin(pitch) * followDistance + CAMERA_HEIGHT_OFFSET,
            target.z + Math.cos(yaw) * horizontalDistance
        );

        camera.lookAt(target.x, target.y, target.z);
    }
}

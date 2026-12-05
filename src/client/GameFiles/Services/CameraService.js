import { CONSTANTS } from "../Constants.js";

const { CAMERA_HEIGHT_OFFSET } = CONSTANTS;

export class CameraService {
    constructor(graphics) {
        this.graphics = graphics;
    }

    /**
     * Positions the render camera using the active camera state and target.
     * @param {object} worldData - Current entity and component data.
     * @returns {void}
     */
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

    /**
     * Computes the follow-camera position and aims it at its target.
     * @param {{ x: number, y: number, z: number }} target - Target world position.
     * @param {{ yaw: number, pitch: number, followDistance: number }} cameraState - Follow-camera settings.
     * @returns {void}
     */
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

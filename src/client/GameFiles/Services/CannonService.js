import * as THREE from "three";
import { CONSTANTS } from "../Constants.js";

const { UP_AXIS } = CONSTANTS;

export class CannonService {
    constructor(graphicsContext) {
        this.scene = graphicsContext.scene;
        this.cannons = new Map();
        this.direction = new THREE.Vector3();
        this.inverseWorldRotation = new THREE.Quaternion();
        this.boatGeometry = new THREE.CylinderGeometry(0.4, 0.4, 2, 8);
        this.boatMaterial = new THREE.MeshStandardMaterial({ color: 0x000420 });
        this.planeGeometry = new THREE.CylinderGeometry(0.08, 0.1, 1.6, 8);
        this.planeMaterial = new THREE.MeshStandardMaterial({ color: 0x20252B });
    }

    /**
     * Synchronizes cannon visuals with cannon entities and their owners.
     * @param {object} worldData - Current entity and component data.
     * @returns {void}
     */
    update(worldData) {
        const activeCannons = new Set();

        for (const [entity, cannon] of worldData.getEntitiesWithComponentData("Cannon")) {
            const position = worldData.getComponent(entity, "Position");
            if (!position) continue;

            activeCannons.add(entity);
            const type = worldData.hasComponent(entity, "Plane") ? "Plane" : "Boat";
            let visual = this.cannons.get(entity);
            if (!visual || visual.type !== type) {
                if (visual) this.removeCannonVisual(entity, visual);
                visual = this.createCannonVisual(type);
                this.cannons.set(entity, visual);
            }

            this.updateCannonVisual(visual, position, cannon);
        }

        for (const [entity, visual] of this.cannons) {
            if (activeCannons.has(entity)) continue;
            this.removeCannonVisual(entity, visual);
        }
    }

    /**
     * Creates a cannon visual using the geometry for a boat or plane.
     * @param {"Plane"|"Boat"} type - Vehicle type that owns the cannon.
     * @returns {{ group: THREE.Group, barrels: Array<THREE.Mesh>, type: string }}
     */
    createCannonVisual(type) {
        const group = new THREE.Group();
        const geometry = type === "Plane" ? this.planeGeometry : this.boatGeometry;
        const material = type === "Plane" ? this.planeMaterial : this.boatMaterial;
        const barrels = [];

        for (let index = 0; index < 2; index += 1) {
            const barrel = new THREE.Mesh(geometry, material);
            group.add(barrel);
            barrels.push(barrel);
        }

        this.scene.add(group);
        return { group, barrels, type };
    }

    /**
     * Updates a cannon model's world transform and barrel aiming direction.
     * @param {object} visual - Cannon group, barrels, and owner type.
     * @param {object} position - Owner position and orientation.
     * @param {object} cannon - Cannon spacing and aiming values.
     * @returns {void}
     */
    updateCannonVisual(visual, position, cannon) {
        const { group, barrels, type } = visual;
        group.position.set(position.x, position.y, position.z);
        if (type === "Plane") {
            group.rotation.order = "YXZ";
            group.rotation.set(-position.pitch, position.yaw, position.roll, "YXZ");
        } else {
            group.rotation.set(0, position.yaw ?? 0, 0);
        }

        const barrelY = type === "Plane" ? 0.02 : 1;
        const barrelZ = type === "Plane" ? 0.7 : 0;
        for (let index = 0; index < barrels.length; index += 1) {
            barrels[index].position.set(
                (index === 0 ? -1 : 1) * cannon.barrelSpacing,
                barrelY,
                barrelZ
            );
        }

        group.getWorldQuaternion(this.inverseWorldRotation).invert();
        this.direction.set(
            Math.sin(cannon.aimYaw) * Math.cos(cannon.aimPitch),
            Math.sin(cannon.aimPitch),
            Math.cos(cannon.aimYaw) * Math.cos(cannon.aimPitch)
        );
        this.direction.applyQuaternion(this.inverseWorldRotation);

        for (const barrel of barrels) {
            barrel.quaternion.setFromUnitVectors(UP_AXIS, this.direction);
        }
    }

    removeCannonVisual(entity, visual) {
        this.scene.remove(visual.group);
        this.cannons.delete(entity);
    }

    /**
     * Removes cannon visuals and releases shared geometry and materials.
     * @returns {void}
     */
    dispose() {
        for (const [entity, visual] of this.cannons) {
            this.removeCannonVisual(entity, visual);
        }

        this.boatGeometry.dispose();
        this.boatMaterial.dispose();
        this.planeGeometry.dispose();
        this.planeMaterial.dispose();
    }
}

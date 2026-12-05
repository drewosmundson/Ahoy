
import * as THREE from "three";

export class BoatService {
    constructor(graphicsContext) {
        this.graphicsContext = graphicsContext;
        this.meshes = new Map();
    }

    /**
     * Synchronizes boat meshes with the current boat entities and positions.
     * @param {object} worldData - Current entity and component data.
     * @returns {void}
     */
    update(worldData) {
        const activeBoats = new Set();

        for (const [entityId] of worldData.getEntitiesWithComponentData("Boat")) {
            const position = worldData.getComponent(entityId, "Position");

            if (!position) continue;

            activeBoats.add(entityId);

            let boat = this.meshes.get(entityId);

            if (!boat) {
                boat = this.createBoatModel();
                this.graphicsContext.scene.add(boat);
                this.meshes.set(entityId, boat);
            }
            boat.position.set(
                position.x,
                position.y,
                position.z
            );

            boat.rotation.y = position.yaw ?? 0;
        }

        // Remove boats that no longer exist or have lost Position.
        for (const [entityId, boat] of this.meshes) {
            if (!activeBoats.has(entityId)) {
                this.graphicsContext.scene.remove(boat);
                this.disposeBoatModel(boat);
                this.meshes.delete(entityId);
            }
        }
    }

    /**
     * Creates the Three.js group used to render a boat.
     * @returns {THREE.Group} The assembled boat model.
     */
    createBoatModel() {
        const boat = new THREE.Group();

        const hull = new THREE.Mesh(
            new THREE.BoxGeometry(3, 1, 6),
            new THREE.MeshStandardMaterial({ color: 0x8B4513 })
        );
        hull.position.y = 0.5;
        boat.add(hull);

        const cabin = new THREE.Mesh(
            new THREE.BoxGeometry(2, 1, 2),
            new THREE.MeshStandardMaterial({ color: 0xA0522D })
        );
        cabin.position.set(0, 1, -1.5);
        boat.add(cabin);

        const mast = new THREE.Mesh(
            new THREE.CylinderGeometry(0.1, 0.1, 4, 8),
            new THREE.MeshStandardMaterial({ color: 0x8B4513 })
        );
        mast.position.set(0, 3, 0);
        boat.add(mast);

        const sail = new THREE.Mesh(
            new THREE.PlaneGeometry(2, 3),
            new THREE.MeshStandardMaterial({
                color: 0xFFFFFF,
                side: THREE.DoubleSide
            })
        );
        sail.rotation.y = Math.PI;
        sail.position.set(0, 3, 0);
        boat.add(sail);

        return boat;
    }

    /**
     * Releases the geometry and materials owned by a boat model.
     * @param {THREE.Object3D} boat - Boat model to dispose.
     * @returns {void}
     */
    disposeBoatModel(boat) {
        boat.traverse((object) => {
            if (object.isMesh) {
                object.geometry.dispose();

                if (Array.isArray(object.material)) {
                    object.material.forEach(material => material.dispose());
                } else {
                    object.material.dispose();
                }
            }
        });
    }

    /**
     * Removes all boat models and releases their Three.js resources.
     * @returns {void}
     */
    dispose() {
        for (const boat of this.meshes.values()) {
            this.graphicsContext.scene.remove(boat);
            this.disposeBoatModel(boat);
        }

        this.meshes.clear();
    }
}

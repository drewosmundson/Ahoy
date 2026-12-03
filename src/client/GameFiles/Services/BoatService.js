
import * as THREE from "three";

export class BoatService {
    constructor(graphicsContext) {
        this.graphicsContext = graphicsContext;
        this.meshes = new Map();
    }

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

            const cannon = worldData.getComponent(entityId, "Cannon");
            if (cannon) {
                const localYaw = cannon.aimYaw - (position.yaw ?? 0);
                const direction = new THREE.Vector3(
                    Math.sin(localYaw) * Math.cos(cannon.aimPitch),
                    Math.sin(cannon.aimPitch),
                    Math.cos(localYaw) * Math.cos(cannon.aimPitch)
                );
                for (const barrel of boat.userData.cannons) {
                    barrel.quaternion.setFromUnitVectors(
                        new THREE.Vector3(0, 1, 0),
                        direction
                    );
                }
            }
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

        const cannonGeometry = new THREE.CylinderGeometry(0.4, 0.4, 2, 8);
        const cannonMaterial = new THREE.MeshStandardMaterial({ color: 0x000420 });
        boat.userData.cannons = [];

        for (const x of [1.5, -1.5]) {
            const cannon = new THREE.Mesh(cannonGeometry, cannonMaterial);
            cannon.position.set(x, 1, 0);
            boat.add(cannon);
            boat.userData.cannons.push(cannon);
        }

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

    dispose() {
        for (const boat of this.meshes.values()) {
            this.graphicsContext.scene.remove(boat);
            this.disposeBoatModel(boat);
        }

        this.meshes.clear();
    }
}

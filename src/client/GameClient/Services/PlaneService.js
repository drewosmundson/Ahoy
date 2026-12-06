import * as THREE from "three";

export class PlaneService {
    constructor(graphicsContext) {
        this.scene = graphicsContext.scene;
        this.planes = new Map();
    }

    /**
     * Synchronizes plane models with active plane entities and positions.
     * @param {object} worldData - Current entity and component data.
     * @returns {void}
     */
    update(worldData) {
        const activePlanes = new Set();

        for (const [entity, planeData] of worldData.getEntitiesWithComponentData("Plane")) {
            const position = worldData.getComponent(entity, "Position");
            if (!position) continue;

            activePlanes.add(entity);
            let plane = this.planes.get(entity);
            if (!plane) {
                plane = this.createPlaneModel();
                this.scene.add(plane);
                this.planes.set(entity, plane);
            }
            plane.position.set(position.x, position.y, position.z);
            plane.rotation.order = "YXZ";
            plane.rotation.set(-position.pitch, position.yaw, position.roll, "YXZ");
            plane.userData.propeller.rotation.z += 0.25 + planeData.throttle * 0.6;
        }

        for (const [entity, plane] of this.planes) {
            if (activePlanes.has(entity)) continue;
            this.scene.remove(plane);
            this.disposePlaneModel(plane);
            this.planes.delete(entity);
        }
    }

    /**
     * Builds a plane model and stores its propeller for animation.
     * @returns {THREE.Group} The assembled plane model.
     */
    createPlaneModel() {
        const plane = new THREE.Group();
        const planeMaterial = new THREE.MeshStandardMaterial({
            color: 0xD5D9DF,
            roughness: 0.62,
            metalness: 0.12,
        });
        const wingMaterial = new THREE.MeshStandardMaterial({
            color: 0xB53A32,
            roughness: 0.68,
        });
        const canopyMaterial = new THREE.MeshStandardMaterial({
            color: 0x69B7D0,
            roughness: 0.28,
            metalness: 0.15,
        });

        const fuselage = new THREE.Mesh(
            new THREE.CylinderGeometry(0.22, 0.38, 4, 12),
            planeMaterial
        );
        fuselage.rotation.x = Math.PI / 2;
        plane.add(fuselage);

        const wings = new THREE.Mesh(
            new THREE.BoxGeometry(8, 0.18, 1.15),
            wingMaterial
        );
        plane.add(wings);

        const tailPlane = new THREE.Mesh(
            new THREE.BoxGeometry(2.4, 0.14, 0.7),
            wingMaterial
        );
        tailPlane.position.set(0, 0.35, -1.55);
        plane.add(tailPlane);

        const tailFin = new THREE.Mesh(
            new THREE.BoxGeometry(0.16, 0.85, 0.68),
            wingMaterial
        );
        tailFin.position.set(0, 0.62, -1.55);
        plane.add(tailFin);

        const canopy = new THREE.Mesh(
            new THREE.SphereGeometry(0.42, 12, 8),
            canopyMaterial
        );
        canopy.scale.set(0.8, 0.75, 1.25);
        canopy.position.set(0, 0.38, 0.35);
        plane.add(canopy);

        const propeller = new THREE.Group();
        propeller.position.z = 2.05;
        const blade = new THREE.Mesh(
            new THREE.BoxGeometry(0.12, 1.7, 0.1),
            planeMaterial
        );
        const crossBlade = blade.clone();
        crossBlade.rotation.z = Math.PI / 2;
        propeller.add(blade, crossBlade);
        plane.add(propeller);
        plane.userData.propeller = propeller;

        return plane;
    }

    /**
     * Releases the geometry and unique materials owned by a plane model.
     * @param {THREE.Object3D} plane - Plane model to dispose.
     * @returns {void}
     */
    disposePlaneModel(plane) {
        const materials = new Set();
        plane.traverse(object => {
            if (!object.isMesh) return;
            object.geometry.dispose();
            if (Array.isArray(object.material)) {
                object.material.forEach(material => materials.add(material));
            } else {
                materials.add(object.material);
            }
        });
        materials.forEach(material => material.dispose());
    }

    /**
     * Removes all plane models and releases their Three.js resources.
     * @returns {void}
     */
    dispose() {
        for (const plane of this.planes.values()) {
            this.scene.remove(plane);
            this.disposePlaneModel(plane);
        }
        this.planes.clear();
    }
}

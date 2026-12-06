
import * as THREE from "three";

export class ProjectileService {
    constructor(graphicsContext) {
        this.scene = graphicsContext.scene;
        this.meshes = new Map();
    }

    /**
     * Creates, positions, and removes projectile meshes to match the world.
     * @param {object} worldData - Current entity and component data.
     * @returns {void}
     */
    update(worldData) {
        const activeProjectiles = new Set();

        for (const [entity, projectile] of worldData.getEntitiesWithComponentData("Projectile")) {
            const position = worldData.getComponent(entity, "Position");
            if (!position) continue;

            activeProjectiles.add(entity);
            let mesh = this.meshes.get(entity);
            if (!mesh) {
                mesh = new THREE.Mesh(
                    new THREE.SphereGeometry(projectile.size, 12, 8),
                    new THREE.MeshStandardMaterial({ color: 0x242424, roughness: 0.85 })
                );
                this.scene.add(mesh);
                this.meshes.set(entity, mesh);
            }
            mesh.position.set(position.x, position.y, position.z);
        }

        for (const [entity, mesh] of this.meshes) {
            if (activeProjectiles.has(entity)) continue;
            this.scene.remove(mesh);
            mesh.geometry.dispose();
            mesh.material.dispose();
            this.meshes.delete(entity);
        }
    }

    /**
     * Removes all projectile meshes and releases their geometry and materials.
     * @returns {void}
     */
    dispose() {
        for (const mesh of this.meshes.values()) {
            this.scene.remove(mesh);
            mesh.geometry.dispose();
            mesh.material.dispose();
        }
        this.meshes.clear();
    }
}
import * as THREE from "three";
import { NoiseGenerator } from "../Components/Heightmap.js";
import { CONSTANTS } from "../Constants.js";

const { WATER_MATERIAL_CONFIG } = CONSTANTS;

export class WaterService {
    constructor(graphicsContext) {
        this.scene = graphicsContext.scene;
        this.noiseGenerator = new NoiseGenerator();
        this.mesh = null;
        this.startedAt = null;
        this.waveConfig = null;
    }

    /**
     * Validates the water entity and creates its animated surface mesh.
     * @param {object} worldData - Current entity and component data.
     * @returns {void}
     * @throws {Error} If the water entity, heightmap, or water settings are invalid.
     */
    start(worldData) {
        const entity = worldData.getFirstEntityWithComponent("Water");

        if (entity === undefined) {
            throw new Error("No entity with Water component found");
        }

        const heightmap = worldData.getComponent(entity, "Heightmap");
        if (
            !Array.isArray(heightmap) ||
            heightmap.length < 2 ||
            !heightmap.every(row =>
                Array.isArray(row) &&
                row.length === heightmap.length &&
                row.every(Number.isFinite)
            )
        ) {
            throw new Error("Water entity must have a valid Heightmap component");
        }

        const water = worldData.getComponent(entity, "Water");
        if (
            !water ||
            !Number.isFinite(water.waterLevel) ||
            !Number.isFinite(water.waveAmplitude) ||
            !Number.isFinite(water.waveFrequency) ||
            !Number.isFinite(water.waveTimeScale)
        ) {
            throw new Error("Invalid Water component");
        }

        const size = heightmap.length;
        const segmentCount = Math.max(1, Math.floor(size / 4));
        const geometry = new THREE.PlaneGeometry(
            size,
            size,
            segmentCount,
            segmentCount
        );
        geometry.rotateX(-Math.PI / 2);

        const material = new THREE.MeshStandardMaterial(WATER_MATERIAL_CONFIG);
        this.mesh = new THREE.Mesh(geometry, material);
        this.mesh.position.y = water.waterLevel;
        this.scene.add(this.mesh);

        this.waveConfig = {
            amplitude: water.waveAmplitude,
            frequency: water.waveFrequency,
            timeScale: water.waveTimeScale,
        };
        this.startedAt = performance.now();
        this.updateWaveSurface(0);
    }

    update(worldData, time = performance.now()) {
        if (!this.mesh) return;

        this.updateWaveSurface(time - this.startedAt);
    }

    /**
     * Recalculates vertex heights and bounds for the animated water surface.
     * @param {number} time - Elapsed animation time in milliseconds.
     * @returns {void}
     */
    updateWaveSurface(time) {
        const positions = this.mesh.geometry.attributes.position;

        for (let i = 0; i < positions.count; i++) {
            positions.setY(
                i,
                this.noiseGenerator.generateWaveNoise(
                    positions.getX(i),
                    positions.getZ(i),
                    time,
                    this.waveConfig
                )
            );
        }

        positions.needsUpdate = true;
        this.mesh.geometry.computeVertexNormals();
        this.mesh.geometry.computeBoundingSphere();
    }

    /**
     * Removes the water surface and releases its geometry and material.
     * @returns {void}
     */
    dispose() {
        if (!this.mesh) return;

        this.scene.remove(this.mesh);
        this.mesh.geometry.dispose();
        this.mesh.material.dispose();
        this.mesh = null;
    }
}

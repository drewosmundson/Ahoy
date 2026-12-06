
import * as THREE from 'three';

export class TerrainService {
    constructor(graphicsContext, worldData) {
        this.scene = graphicsContext.scene;
        this.lowPoly = true;

        this.heightmap = null;
        this.mapSize = 0;
        this.mesh = null;
        this.underMesh = null;
    }

    /**
     * Loads and validates the world heightmap, then creates both terrain meshes.
     * @param {object} worldData - Current entity and component data.
     * @returns {void}
     * @throws {Error} If no valid heightmap component is available.
     */
    start(worldData) {
        const entity = worldData.getFirstEntityWithComponent("Heightmap");

        if (entity === undefined) {
            throw new Error("No entity with Heightmap component found");
        }

        this.heightmap = worldData.getComponent(entity, "Heightmap");

        if (
            !Array.isArray(this.heightmap) ||
            this.heightmap.length < 2 ||
            !this.heightmap.every(row =>
                Array.isArray(row) &&
                row.length === this.heightmap.length &&
                row.every(Number.isFinite)
            )
        ) {
            throw new Error("Invalid heightmap component");
        }

        this.mapSize = this.heightmap.length;

        this.mesh = this.createTerrainMesh();
        this.scene.add(this.mesh);

        this.underMesh = this.createUnderMesh();
        this.underMesh.position.y = -1;
        this.scene.add(this.underMesh);
    }

    update(worldData) {
        // Terrain updates go here.
    }

    /**
     * Creates the base plane beneath the generated terrain.
     * @returns {THREE.Mesh} The terrain underlay mesh.
     */
    createUnderMesh() {
        const size = this.mapSize;
        const segmentCount = this.lowPoly
            ? Math.floor(size / 4)
            : size - 1;

        const geometry = new THREE.PlaneGeometry(
            size,
            size,
            segmentCount,
            segmentCount
        );

        geometry.rotateX(-Math.PI / 2);

        const material = new THREE.MeshStandardMaterial({
            color: 0x3d8c40,
        });

        return new THREE.Mesh(geometry, material);
    }

    /**
     * Builds a mesh and maps heightmap samples onto its vertices.
     * @returns {THREE.Mesh} The generated terrain mesh.
     */
    createTerrainMesh() {
        const size = this.mapSize;
        const segmentCount = this.lowPoly
            ? Math.floor(size / 4)
            : size - 1;

        const geometry = new THREE.PlaneGeometry(
            size,
            size,
            segmentCount,
            segmentCount
        );

        geometry.rotateX(-Math.PI / 2);

        const vertices = geometry.attributes.position.array;

        for (let i = 0, j = 0; i < vertices.length; i += 3, j++) {
            const x = this.lowPoly
                ? Math.floor((j % (segmentCount + 1)) * (size / segmentCount))
                : j % size;

            const y = this.lowPoly
                ? Math.floor(
                    Math.floor(j / (segmentCount + 1)) *
                    (size / segmentCount)
                )
                : Math.floor(j / size);

            if (x < size && y < size) {
                vertices[i + 1] = this.heightmap[y][x];
            }
        }

        geometry.attributes.position.needsUpdate = true;
        geometry.computeVertexNormals();
        geometry.computeBoundingSphere();

        const material = new THREE.MeshStandardMaterial({
            color: 0x3d8c40,
            flatShading: this.lowPoly,
            side: THREE.DoubleSide,
        });

        return new THREE.Mesh(geometry, material);
    }

    /**
     * Toggles terrain mesh detail and rebuilds the visible terrain.
     * @returns {"Low Poly"|"Regular"} The selected terrain mode.
     */
    toggleTerrainMode() {
        this.lowPoly = !this.lowPoly;

        if (this.mesh) {
            this.scene.remove(this.mesh);
            this.mesh.geometry.dispose();
            this.mesh.material.dispose();
        }

        this.mesh = this.createTerrainMesh();
        this.scene.add(this.mesh);

        return this.lowPoly ? 'Low Poly' : 'Regular';
    }

    /**
     * Returns the heightmap sample at a world-space coordinate.
     * @param {number} x - World-space horizontal coordinate.
     * @param {number} z - World-space depth coordinate.
     * @returns {number} Sampled terrain height, or 0 outside the map.
     */
    getHeightAt(x, z) {
        const normalizedX = (x + this.mapSize / 2) / this.mapSize;
        const normalizedZ = (z + this.mapSize / 2) / this.mapSize;

        const heightmapX = Math.floor(normalizedX * (this.mapSize - 1));
        const heightmapZ = Math.floor(normalizedZ * (this.mapSize - 1));

        if (
            heightmapX >= 0 && heightmapX < this.mapSize &&
            heightmapZ >= 0 && heightmapZ < this.mapSize
        ) {
            return this.heightmap[heightmapZ][heightmapX];
        }

        return 0;
    }
}





// import * as THREE from 'three';


// export class TerrainService {
//     constructor(graphicsContext, worldData) {
//         this.scene = graphicsContext.scene;
//         this.lowPoly = true;

//     }

//     start(worldData) {
//         const entity = worldData.getFirstEntityWithComponent("Heightmap");

//         if (entity === undefined) {
//             console.error("No entity with Heightmap component found");
//             return;
//         }

//         this.heightmap = worldData.getComponent(entity, "Heightmap");

//         if (!Array.isArray(this.heightmap) || this.heightmap.length < 2) {
//             throw new Error("Invalid heightmap component");
//         }

//         this.mapSize = this.heightmap.length;

//         this.mesh = this.createTerrainMesh();
//         this.scene.add(this.mesh);

//         this.underMesh = this.createUnderMesh();
//         this.scene.add(this.underMesh);
//     }
//     update(worldData) {
        
//         // //datashape heightmapChanges {x, y, change}

//         // const x = worldData.heightmapChanges.x 
//         // const y = worldData.heightmapChanges.y
//         // const change = worldData.heightmapChanges
//         // worldData.heightmap[x][y] += change
        
//     }

//     createUnderMesh() {
//         const size = this.mapSize ;
//         const segmentCount = this.lowPoly ? Math.floor(size / 4) : size - 1;
//         const geometry = new THREE.PlaneGeometry(size, size, segmentCount, segmentCount);
//         geometry.rotateX(-Math.PI / 2);

//         const material = new THREE.MeshStandardMaterial({
//         color: 0x3d8c40,
//         });

//         return new THREE.Mesh(geometry, material);
//     }

//     createTerrainMesh() {
//         const size = this.mapSize;
//         const segmentCount = this.lowPoly ? Math.floor(size / 4) : size - 1;
//         const geometry = new THREE.PlaneGeometry(this.mapSize, this.mapSize, segmentCount, segmentCount);
//         geometry.rotateX(-Math.PI / 2);

//         const vertices = geometry.attributes.position.array;

//         for (let i = 0, j = 0; i < vertices.length; i += 3, j++) {
//         const x = this.lowPoly
//             ? Math.floor((j % (segmentCount + 1)) * (size / segmentCount))
//             : Math.floor(j % size);
//         const y = this.lowPoly
//             ? Math.floor(Math.floor(j / (segmentCount + 1)) * (size / segmentCount))
//             : Math.floor(j / size);
        
//             if (x < size && y < size) {
//             vertices[i + 1] = this.heightmap[y][x];
//             }
//         }
        
//         geometry.computeVertexNormals();

//         const material = new THREE.MeshStandardMaterial({
//         color: 0x3d8c40,
//         flatShading: this.lowPoly,
//         wireframe: false,

//         });

//         return new THREE.Mesh(geometry, material);
//     }

//     toggleTerrainMode() {
//         this.lowPoly = !this.lowPoly;
//         this.scene.remove(this.mesh);
//         this.mesh = this.createTerrainMesh();
//         this.scene.add(this.mesh);
//         return this.lowPoly ? 'Low Poly' : 'Regular';
//     }

//     getHeightAt(x, z) {
//         const normalizedX = (x + this.mapSize / 2) / this.mapSize;
//         const normalizedZ = (z + this.mapSize / 2) / this.mapSize;

//         const heightmapX = Math.floor(normalizedX * (this.mapSize - 1));
//         const heightmapZ = Math.floor(normalizedZ * (this.mapSize - 1));

//         if (
//         heightmapX >= 0 && heightmapX < this.mapSize &&
//         heightmapZ >= 0 && heightmapZ < this.mapSize
//         ) {
//         const height = this.heightmap[heightmapZ][heightmapX];
//         return height
//         }

//         return 0;
//     }
// }

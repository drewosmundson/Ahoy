import WorldData from "../client/Engine/WorldData.js";
import { Boat } from "../client/GameFiles/Components/Boat.js";
import { Cannon } from "../client/GameFiles/Components/Cannon.js";
import { Controlled } from "../client/GameFiles/Components/Controlled.js";
import { Health } from "../client/GameFiles/Components/Health.js";
import { Position } from "../client/GameFiles/Components/Position.js";
import { Projectile } from "../client/GameFiles/Components/Projectile.js";
import { Velocity } from "../client/GameFiles/Components/Velocity.js";
import { CannonSystem } from "../client/GameFiles/Systems/CannonSystem.js";
import { MovementSystem } from "../client/GameFiles/Systems/MovementSystem.js";
import { BoatControlSystem } from "../client/GameFiles/Systems/BoatControlSystem.js";
import { CollisionSystem } from "../client/GameFiles/Systems/CollisionSystem.js";
import { isMatchInput } from "../shared/lobby.events.js";

const COMPONENTS = { Boat, Cannon, Controlled, Health, Position, Projectile, Velocity };

export class MatchSimulation {
    constructor(code, players) {
        this.code = code;
        this.worldData = new WorldData(COMPONENTS);
        this.playerEntities = new Map();
        this.entityPlayers = new Map();
        this.controls = new Map();
        this.inputSequences = new Map();
        this.fireSequences = new Map();
        this.previousSnapshot = new Map();
        this.initialPlayerCount = 0;
        this.status = "running";
        this.winnerId = null;
        this.tickCount = 0;
        this.systems = [
            new BoatControlSystem(),
            new MovementSystem(),
            new CannonSystem(COMPONENTS, { useCamera: false }),
            new CollisionSystem(),
        ];

        let index = 0;
        for (const player of players) {
            const entity = index++;
            this.playerEntities.set(player.id, entity);
            this.entityPlayers.set(entity, player.id);
            this.controls.set(player.id, {
                actions: new Set(),
                aimYaw: 0,
                aimPitch: 0,
                fire: false,
            });
            this.inputSequences.set(player.id, 0);
            this.fireSequences.set(player.id, 0);
            this.initialPlayerCount += 1;
            this.worldData.apply([{
                type: "newEntity",
                components: {
                    Boat: Boat.create(),
                    Cannon: Cannon.create(),
                    Controlled: Controlled.create(),
                    Health: Health.create(),
                    Position: Position.create({
                        x: (entity % 4) * 20,
                        y: 40,
                        z: Math.floor(entity / 4) * 20,
                    }),
                    Velocity: Velocity.create({}),
                },
            }]);
        }
    }

    setPlayerInput(playerId, input) {
        if (!this.playerEntities.has(playerId)) {
            throw new Error(`Unknown match player: ${playerId}`);
        }
        if (!isMatchInput(input)) {
            throw new TypeError("Invalid player input.");
        }
        const previousSeq = this.inputSequences.get(playerId);
        const previousFireSeq = this.fireSequences.get(playerId);
        if (
            input.seq <= previousSeq ||
            input.seq > this.tickCount + 600 ||
            input.fireSeq < previousFireSeq ||
            input.fireSeq > previousFireSeq + 8
        ) {
            throw new RangeError("Out-of-range or stale player input.");
        }

        this.inputSequences.set(playerId, input.seq);
        this.controls.set(playerId, {
            actions: new Set(input.actions),
            aimYaw: input.aimYaw,
            aimPitch: input.aimPitch,
            fire: input.fireSeq > previousFireSeq,
        });
        this.fireSequences.set(playerId, input.fireSeq);
    }

    removePlayer(playerId) {
        const entity = this.playerEntities.get(playerId);
        if (entity === undefined) return false;
        this.worldData.apply([{ type: "destroyEntity", entity }]);
        this.playerEntities.delete(playerId);
        this.entityPlayers.delete(entity);
        this.controls.delete(playerId);
        this.inputSequences.delete(playerId);
        this.fireSequences.delete(playerId);
        this.finishIfDecided();
        return true;
    }

    step(dt) {
        if (!Number.isFinite(dt) || dt <= 0) {
            throw new Error(`MatchSimulation received invalid dt: ${dt}`);
        }
        if (this.status !== "running") return;

        const controls = new Map();
        const playerControls = new Map();
        for (const [playerId, entity] of this.playerEntities) {
            const input = this.controls.get(playerId);
            controls.set(entity, input.actions);
            playerControls.set(entity, input);
        }
        const events = { controls, playerControls };
        const changes = [];

        for (const system of this.systems) {
            changes.push(...system.update(dt, this.worldData, events));
        }
        this.worldData.apply(changes);
        for (const input of this.controls.values()) input.fire = false;
        this.tickCount += 1;
        this.finishIfDecided();
    }

    createSnapshot(full = false) {
        const current = new Map();
        for (const [netId, position] of this.worldData.getEntitiesWithComponentData("Position")) {
            const isBoat = this.worldData.hasComponent(netId, "Boat");
            const isProjectile = this.worldData.hasComponent(netId, "Projectile");
            if (!isBoat && !isProjectile) continue;

            const velocity = this.worldData.getComponent(netId, "Velocity") ?? {};
            const health = this.worldData.getComponent(netId, "Health");
            const cannon = this.worldData.getComponent(netId, "Cannon");
            const projectile = this.worldData.getComponent(netId, "Projectile");
            const ownerEntity = projectile?.owner;
            current.set(netId, {
                netId,
                kind: isBoat ? "boat" : "projectile",
                ownerId: isBoat
                    ? this.entityPlayers.get(netId) ?? null
                    : this.entityPlayers.get(ownerEntity) ?? null,
                x: position.x,
                y: position.y,
                z: position.z,
                yaw: position.yaw ?? 0,
                pitch: position.pitch ?? 0,
                roll: position.roll ?? 0,
                vx: velocity.x ?? 0,
                vy: velocity.y ?? 0,
                vz: velocity.z ?? 0,
                health: health?.current ?? null,
                maxHealth: health?.max ?? null,
                aimYaw: cannon?.aimYaw ?? null,
                aimPitch: cannon?.aimPitch ?? null,
                cooldownRemaining: cannon?.cooldownRemaining ?? null,
                size: projectile?.size ?? null,
                remainingLifetime: projectile?.remainingLifetime ?? null,
                gravity: projectile?.gravity ?? null,
            });
        }

        const entities = full
            ? [...current.values()]
            : [...current].filter(([id, entity]) =>
                entity.kind === "boat" ||
                JSON.stringify(entity) !== JSON.stringify(this.previousSnapshot.get(id))
            ).map(([, entity]) => entity);
        const removed = full
            ? []
            : [...this.previousSnapshot.keys()].filter(id => !current.has(id));
        this.previousSnapshot = current;

        return {
            code: this.code,
            tick: this.tickCount,
            time: this.tickCount / 60,
            full,
            status: this.status,
            winnerId: this.winnerId,
            acknowledgedInputs: Object.fromEntries(this.inputSequences),
            entities,
            removed,
        };
    }

    finishIfDecided() {
        if (this.initialPlayerCount < 2 || this.status !== "running") return;
        const alive = [...this.playerEntities].filter(([, entity]) =>
            this.worldData.getComponent(entity, "Health")?.current > 0
        );
        if (alive.length <= 1) {
            this.status = "finished";
            this.winnerId = alive[0]?.[0] ?? null;
        }
    }
}

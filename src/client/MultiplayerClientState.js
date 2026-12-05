import { LobbyEvents } from "../shared/lobby.events.js";
import { Boat } from "./GameFiles/Components/Boat.js";
import { Cannon } from "./GameFiles/Components/Cannon.js";
import { Controlled } from "./GameFiles/Components/Controlled.js";
import { Health } from "./GameFiles/Components/Health.js";
import { Position } from "./GameFiles/Components/Position.js";
import { Projectile } from "./GameFiles/Components/Projectile.js";
import { Velocity } from "./GameFiles/Components/Velocity.js";
import { MovementSystem } from "./GameFiles/Systems/MovementSystem.js";
import { createBoatControlChange } from "./GameFiles/Systems/BoatControlSystem.js";

const FIXED_DT = 1 / 60;
const MAX_PENDING_INPUTS = 240;
const INTERPOLATION_DELAY = 0.1;

export class MultiplayerClientState {
    constructor(lobbyBus, code, playerId, onMatchEnded) {
        this.lobbyBus = lobbyBus;
        this.code = code;
        this.playerId = playerId;
        this.onMatchEnded = onMatchEnded;
        this.worldData = null;
        this.entityByNetId = new Map();
        this.samplesByNetId = new Map();
        this.pendingInputs = [];
        this.queuedSnapshots = [];
        this.localEntity = undefined;
        this.serverOffset = null;
        this.lastSnapshotTick = -1;
        this.status = "running";
        this.ended = false;
        this.movementSystem = new MovementSystem();
        this.subscriptions = [
            lobbyBus.on(LobbyEvents.MATCH_SNAPSHOT, snapshot => this.receiveSnapshot(snapshot)),
            lobbyBus.on(LobbyEvents.MATCH_ENDED, result => this.receiveMatchEnded(result)),
        ];
    }

    bindWorld(worldData) {
        this.worldData = worldData;
        for (const snapshot of this.queuedSnapshots) this.applySnapshot(snapshot);
        this.queuedSnapshots = [];
    }

    receiveSnapshot(snapshot) {
        if (snapshot.code !== this.code || snapshot.tick < this.lastSnapshotTick) return;
        if (!this.worldData) {
            this.queuedSnapshots.push(snapshot);
            return;
        }
        this.applySnapshot(snapshot);
    }

    applySnapshot(snapshot) {
        this.lastSnapshotTick = snapshot.tick;
        this.status = snapshot.status;
        const receivedAt = performance.now() / 1000;
        const measuredOffset = receivedAt - snapshot.time;
        this.serverOffset = this.serverOffset === null
            ? measuredOffset
            : this.serverOffset + (measuredOffset - this.serverOffset) * 0.1;

        const present = new Set(snapshot.entities.map(entity => entity.netId));
        if (snapshot.full) {
            for (const netId of this.entityByNetId.keys()) {
                if (!present.has(netId)) this.removeNetworkEntity(netId);
            }
        }
        for (const netId of snapshot.removed) this.removeNetworkEntity(netId);

        for (const networkEntity of snapshot.entities) {
            const localEntity = this.entityByNetId.get(networkEntity.netId) ??
                this.createNetworkEntity(networkEntity);
            if (networkEntity.kind === "boat" && networkEntity.ownerId === this.playerId) {
                this.localEntity = localEntity;
                this.reconcileLocalEntity(localEntity, networkEntity, snapshot);
                this.targetCameraAt(localEntity);
            } else {
                this.updateNonPositionState(localEntity, networkEntity);
                this.addRemoteSample(networkEntity.netId, networkEntity, snapshot.time);
            }
        }
    }

    createNetworkEntity(entity) {
        const components = {
            Position: Position.create(entity),
        };
        if (entity.kind === "boat") {
            components.Boat = Boat.create();
            components.Health = Health.create({
                current: entity.health,
                max: entity.maxHealth,
            });
            components.Cannon = Cannon.create({
                aimYaw: entity.aimYaw,
                aimPitch: entity.aimPitch,
                cooldownRemaining: entity.cooldownRemaining,
            });
            if (entity.ownerId === this.playerId) {
                components.Controlled = Controlled.create();
                components.Velocity = Velocity.create({
                    x: entity.vx,
                    y: entity.vy,
                    z: entity.vz,
                });
            }
        } else {
            components.Projectile = Projectile.create({
                size: entity.size,
                remainingLifetime: Math.max(0.001, entity.remainingLifetime),
                gravity: entity.gravity,
            });
        }
        const [localEntity] = this.worldData.apply([{
            type: "newEntity",
            components,
        }]);
        this.entityByNetId.set(entity.netId, localEntity);
        return localEntity;
    }

    reconcileLocalEntity(localEntity, entity, snapshot) {
        const currentCannon = this.worldData.getComponent(localEntity, "Cannon");
        const acknowledged = snapshot.acknowledgedInputs[this.playerId] ?? 0;
        this.worldData.apply([{
            type: "updateEntityComponents",
            entity: localEntity,
            components: {
                Position: Position.create(entity),
                Velocity: Velocity.create({
                    x: entity.vx,
                    y: entity.vy,
                    z: entity.vz,
                }),
                Health: Health.create({
                    current: entity.health,
                    max: entity.maxHealth,
                }),
                Cannon: {
                    ...currentCannon,
                    aimYaw: entity.aimYaw,
                    aimPitch: entity.aimPitch,
                    cooldownRemaining: entity.cooldownRemaining,
                },
            },
        }]);

        this.pendingInputs = this.pendingInputs.filter(input => input.seq > acknowledged);
        for (const input of this.pendingInputs) {
            const control = createBoatControlChange(
                this.worldData,
                localEntity,
                new Set(input.actions)
            );
            if (control) this.worldData.apply([control]);
            this.worldData.apply(this.movementSystem.update(FIXED_DT, this.worldData, {}));
        }
    }

    updateNonPositionState(localEntity, entity) {
        if (entity.kind !== "boat") return;
        const cannon = this.worldData.getComponent(localEntity, "Cannon");
        this.worldData.apply([{
            type: "updateEntityComponents",
            entity: localEntity,
            components: {
                Health: Health.create({
                    current: entity.health,
                    max: entity.maxHealth,
                }),
                Cannon: {
                    ...cannon,
                    aimYaw: entity.aimYaw,
                    aimPitch: entity.aimPitch,
                    cooldownRemaining: entity.cooldownRemaining,
                },
            },
        }]);
    }

    targetCameraAt(entity) {
        const cameraEntity = this.worldData.getFirstEntityWithComponent("CameraState");
        if (cameraEntity === undefined) return;
        const camera = this.worldData.getComponent(cameraEntity, "CameraState");
        if (camera.targetEntity !== entity) {
            this.worldData.apply([{
                type: "updateEntityComponents",
                entity: cameraEntity,
                components: {
                    CameraState: { ...camera, targetEntity: entity },
                },
            }]);
        }
    }

    addRemoteSample(netId, entity, time) {
        let samples = this.samplesByNetId.get(netId);
        if (!samples) {
            samples = [];
            this.samplesByNetId.set(netId, samples);
        }
        const previous = samples.at(-1);
        if (previous?.time === time) samples[samples.length - 1] = { ...entity, time };
        else samples.push({ ...entity, time });
        if (samples.length > 32) samples.splice(0, samples.length - 32);
    }

    interpolateRemoteEntities(worldData) {
        if (this.serverOffset === null) return [];
        const renderTime = performance.now() / 1000 -
            this.serverOffset -
            INTERPOLATION_DELAY;
        const changes = [];

        for (const [netId, samples] of this.samplesByNetId) {
            const localEntity = this.entityByNetId.get(netId);
            if (localEntity === undefined || localEntity === this.localEntity) continue;

            const transform = interpolateSamples(samples, renderTime);
            if (!transform) continue;
            const position = worldData.getComponent(localEntity, "Position");
            if (!position) continue;
            changes.push({
                type: "updateEntityComponents",
                entity: localEntity,
                components: { Position: { ...position, ...transform } },
            });
        }
        return changes;
    }

    recordInput(input, send) {
        this.pendingInputs.push(input);
        if (this.pendingInputs.length > MAX_PENDING_INPUTS) {
            this.pendingInputs.shift();
        }
        if (send) this.lobbyBus.sendInput(input);
    }

    removeNetworkEntity(netId) {
        const localEntity = this.entityByNetId.get(netId);
        if (localEntity !== undefined) {
            this.worldData.apply([{ type: "destroyEntity", entity: localEntity }]);
            this.entityByNetId.delete(netId);
        }
        this.samplesByNetId.delete(netId);
        if (localEntity === this.localEntity) this.localEntity = undefined;
    }

    receiveMatchEnded(result) {
        if (result.code !== this.code || this.ended) return;
        this.ended = true;
        this.status = "finished";
        this.onMatchEnded?.(result.winnerId === this.playerId);
    }

    dispose() {
        for (const subscription of this.subscriptions) subscription.unsubscribe();
        this.subscriptions.length = 0;
        this.pendingInputs.length = 0;
        this.queuedSnapshots.length = 0;
    }
}

function interpolateSamples(samples, time) {
    if (samples.length === 0) return null;
    if (time <= samples[0].time) return samplePosition(samples[0]);

    for (let index = 1; index < samples.length; index += 1) {
        const before = samples[index - 1];
        const after = samples[index];
        if (time > after.time) continue;
        const amount = (time - before.time) / (after.time - before.time);
        return {
            x: lerp(before.x, after.x, amount),
            y: lerp(before.y, after.y, amount),
            z: lerp(before.z, after.z, amount),
            yaw: lerpAngle(before.yaw, after.yaw, amount),
            pitch: lerp(before.pitch, after.pitch, amount),
            roll: lerp(before.roll, after.roll, amount),
        };
    }

    const newest = samples.at(-1);
    const extrapolation = Math.min(0.1, Math.max(0, time - newest.time));
    return {
        x: newest.x + newest.vx * extrapolation,
        y: newest.y + newest.vy * extrapolation,
        z: newest.z + newest.vz * extrapolation,
        yaw: newest.yaw,
        pitch: newest.pitch,
        roll: newest.roll,
    };
}

function samplePosition(sample) {
    return {
        x: sample.x,
        y: sample.y,
        z: sample.z,
        yaw: sample.yaw,
        pitch: sample.pitch,
        roll: sample.roll,
    };
}

const lerp = (from, to, amount) => from + (to - from) * amount;
const lerpAngle = (from, to, amount) =>
    from + Math.atan2(Math.sin(to - from), Math.cos(to - from)) * amount;

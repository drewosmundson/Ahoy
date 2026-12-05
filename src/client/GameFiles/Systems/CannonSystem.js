import { CONSTANTS } from "../Constants.js";
import { EVENTS } from "../Events.js";

const { ZERO_VELOCITY } = CONSTANTS;

export class CannonSystem {
    constructor(components) {
        this.components = components;
    }

    /**
     * Advances projectiles and fires eligible cannons in response to input.
     * @param {number} dt - Elapsed simulation time in seconds.
     * @param {object} worldData - Current entity and component data.
     * @param {object} events - Input events for this simulation step.
     * @returns {Array<object>} ECS changes for projectiles and cannons.
     * @throws {Error} If the time step is negative or not finite.
     */
    update(dt, worldData, events) {
        if (!Number.isFinite(dt) || dt < 0) {
            throw new Error(`CannonSystem received invalid dt: ${dt}`);
        }

        const changes = [];
        for (const [entity, projectile] of worldData.getEntitiesWithComponentData("Projectile")) {
            const remainingLifetime = projectile.remainingLifetime - dt;
            if (remainingLifetime <= 0) {
                changes.push({ type: "destroyEntity", entity });
                continue;
            }

            const components = {
                Projectile: { ...projectile, remainingLifetime },
            };
            const velocity = worldData.getComponent(entity, "Velocity");
            if (velocity && projectile.gravity > 0) {
                components.Velocity = {
                    ...velocity,
                    y: velocity.y - projectile.gravity * dt,
                };
            }
            changes.push({
                type: "updateEntityComponents",
                entity,
                components,
            });
        }

        const cameraByTarget = new Map();
        for (const [cameraEntity, camera] of worldData.getEntitiesWithComponentData("CameraState")) {
            cameraByTarget.set(camera.targetEntity, { cameraEntity, camera });
        }

        const fireRequested = (events[EVENTS.KEY_DOWN] ?? []).some(({ action }) => action === "fireCannon");
        let fired = false;

        for (const [entity, cannon] of worldData.getEntitiesWithComponentData("Cannon")) {
            const position = worldData.getComponent(entity, "Position");
            if (!position) continue;

            const cameraEntry = cameraByTarget.get(entity);
            const camera = cameraEntry?.camera;
            const aimYaw = camera ? camera.yaw + Math.PI : cannon.aimYaw;
            const aimPitch = camera ? -camera.pitch : cannon.aimPitch;
            let cooldownRemaining = Math.max(0, cannon.cooldownRemaining - dt);
            let nextSide = cannon.nextSide;

            if (fireRequested && !fired && camera && cooldownRemaining === 0) {
                const direction = {
                    x: Math.sin(aimYaw) * Math.cos(aimPitch),
                    y: Math.sin(aimPitch),
                    z: Math.cos(aimYaw) * Math.cos(aimPitch),
                };
                const boatVelocity = worldData.getComponent(entity, "Velocity") ?? ZERO_VELOCITY;
                const sideX = cannon.nextSide * cannon.barrelSpacing;
                const boatCos = Math.cos(position.yaw);
                const boatSin = Math.sin(position.yaw);

                changes.push({
                    type: "newEntity",
                    components: {
                        Position: this.components.Position.create({
                            x: position.x + sideX * boatCos + direction.x * cannon.muzzleDistance,
                            y: position.y + cannon.barrelHeight + direction.y * cannon.muzzleDistance,
                            z: position.z - sideX * boatSin + direction.z * cannon.muzzleDistance,
                            yaw: aimYaw,
                            pitch: aimPitch,
                        }),
                        Velocity: this.components.Velocity.create({
                            x: boatVelocity.x + direction.x * cannon.projectileSpeed,
                            y: boatVelocity.y + direction.y * cannon.projectileSpeed,
                            z: boatVelocity.z + direction.z * cannon.projectileSpeed,
                        }),
                        Projectile: this.components.Projectile.create({
                            size: cannon.projectileSize,
                            remainingLifetime: cannon.projectileLifetime,
                            gravity: cannon.projectileGravity,
                            owner: entity,
                        }),
                    },
                });
                cooldownRemaining = cannon.reloadTime;
                nextSide *= -1;
                fired = true;
            }

            changes.push({
                type: "updateEntityComponents",
                entity,
                components: {
                    Cannon: {
                        ...cannon,
                        aimYaw,
                        aimPitch,
                        cooldownRemaining,
                        nextSide,
                    },
                },
            });
        }

        return changes;
    }
}

const ZERO_VELOCITY = { x: 0, y: 0, z: 0 };
const MAX_PROJECTILES = 100;

export class CannonSystem {
    constructor(components, { useCamera = true } = {}) {
        this.components = components;
        this.useCamera = useCamera;
    }

    update(dt, worldData, events) {
        if (!Number.isFinite(dt) || dt < 0) {
            throw new Error(`CannonSystem received invalid dt: ${dt}`);
        }

        const changes = [];
        let projectileCount = 0;
        for (const [entity, projectile] of worldData.getEntitiesWithComponentData("Projectile")) {
            projectileCount += 1;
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
        if (this.useCamera) {
            for (const [cameraEntity, camera] of worldData.getEntitiesWithComponentData("CameraState")) {
                cameraByTarget.set(camera.targetEntity, { cameraEntity, camera });
            }
        }

        const fireRequested = (events.keyDown ?? []).some(({ action }) => action === "fireCannon");
        let fired = false;

        for (const [entity, cannon] of worldData.getEntitiesWithComponentData("Cannon")) {
            const position = worldData.getComponent(entity, "Position");
            if (!position) continue;

            const cameraEntry = cameraByTarget.get(entity);
            const camera = cameraEntry?.camera;
            const playerControl = events.playerControls?.get(entity);
            const aimYaw = playerControl?.aimYaw ??
                (camera ? camera.yaw + Math.PI : cannon.aimYaw);
            const aimPitch = playerControl?.aimPitch ??
                (camera ? -camera.pitch : cannon.aimPitch);
            let cooldownRemaining = Math.max(0, cannon.cooldownRemaining - dt);
            let nextSide = cannon.nextSide;
            const shouldFire = playerControl
                ? playerControl.fire
                : fireRequested && !fired && camera;

            if (shouldFire && cooldownRemaining === 0 && projectileCount < MAX_PROJECTILES) {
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
                projectileCount += 1;
                if (!playerControl) fired = true;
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

const BOAT_RADIUS = 3.2;
const BOAT_HEIGHT = 2;
const PROJECTILE_DAMAGE = 25;

export class CollisionSystem {
    update(dt, worldData) {
        const changes = [];
        const healthByEntity = new Map(
            [...worldData.getEntitiesWithComponentData("Health")]
        );

        for (const [projectileEntity, projectile] of
            worldData.getEntitiesWithComponentData("Projectile")) {
            const position = worldData.getComponent(projectileEntity, "Position");
            const velocity = worldData.getComponent(projectileEntity, "Velocity");
            if (!position || !velocity) continue;

            const end = {
                x: position.x + velocity.x * dt,
                y: position.y + velocity.y * dt,
                z: position.z + velocity.z * dt,
            };

            for (const [boatEntity, health] of healthByEntity) {
                if (
                    boatEntity === projectile.owner ||
                    health.current <= 0 ||
                    !worldData.hasComponent(boatEntity, "Boat")
                ) {
                    continue;
                }

                const boat = worldData.getComponent(boatEntity, "Position");
                if (!boat) continue;
                const time = closestTime(position, end, boat);
                const hit = pointAt(position, end, time);
                const radius = BOAT_RADIUS + projectile.size;
                if (
                    (hit.x - boat.x) ** 2 + (hit.z - boat.z) ** 2 > radius ** 2 ||
                    Math.abs(hit.y - (boat.y + BOAT_HEIGHT / 2)) >
                        BOAT_HEIGHT / 2 + projectile.size
                ) {
                    continue;
                }

                const nextHealth = {
                    ...health,
                    current: Math.max(0, health.current - PROJECTILE_DAMAGE),
                };
                healthByEntity.set(boatEntity, nextHealth);
                changes.push({
                    type: "updateEntityComponents",
                    entity: boatEntity,
                    components: { Health: nextHealth },
                });
                changes.push({ type: "destroyEntity", entity: projectileEntity });
                break;
            }
        }

        return changes;
    }
}

function closestTime(start, end, point) {
    const dx = end.x - start.x;
    const dy = end.y - start.y;
    const dz = end.z - start.z;
    const lengthSquared = dx * dx + dy * dy + dz * dz;
    if (lengthSquared === 0) return 0;
    return Math.max(0, Math.min(1, (
        (point.x - start.x) * dx +
        (point.y - start.y) * dy +
        (point.z - start.z) * dz
    ) / lengthSquared));
}

function pointAt(start, end, time) {
    return {
        x: start.x + (end.x - start.x) * time,
        y: start.y + (end.y - start.y) * time,
        z: start.z + (end.z - start.z) * time,
    };
}

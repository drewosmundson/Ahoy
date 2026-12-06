export class Cannon {
    /**
     * Creates cannon settings after validating projectile and barrel values.
     * @param {object} [config] - Projectile, reload, barrel, and aiming settings.
     * @returns {object} The validated cannon component.
     * @throws {Error} If a cannon setting is invalid.
     */
    static create({
        projectileSpeed = 45,
        projectileGravity = 9.8,
        projectileLifetime = 8,
        projectileSize = 0.35,
        reloadTime = 0.65,
        muzzleDistance = 1.2,
        barrelSpacing = 1.5,
        barrelHeight = 1.3,
        cooldownRemaining = 0,
        aimYaw = 0,
        aimPitch = 0,
        nextSide = 1,
    } = {}) {
        const values = {
            projectileSpeed,
            projectileGravity,
            projectileLifetime,
            projectileSize,
            reloadTime,
            muzzleDistance,
            barrelSpacing,
            barrelHeight,
            cooldownRemaining,
            aimYaw,
            aimPitch,
        };

        for (const [name, value] of Object.entries(values)) {
            if (!Number.isFinite(value)) {
                throw new Error(`Invalid cannon ${name}: ${value}`);
            }
        }

        if (projectileSpeed <= 0 || projectileLifetime <= 0 || projectileSize <= 0) {
            throw new Error("Cannon speed, projectile lifetime, and size must be positive");
        }
        if (projectileGravity < 0 || reloadTime < 0 || muzzleDistance < 0 || barrelSpacing < 0) {
            throw new Error("Cannon gravity, reload time, and muzzle offsets cannot be negative");
        }
        if (nextSide !== 1 && nextSide !== -1) {
            throw new Error(`Invalid cannon side: ${nextSide}`);
        }

        return {
            ...values,
            nextSide,
        };
    }
}

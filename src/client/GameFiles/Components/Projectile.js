
export class Projectile {
    static create({
        size = 0.35,
        remainingLifetime = 8,
        gravity = 9.8,
        owner = null,
    } = {}) {
        if (!Number.isFinite(size) || size <= 0) {
            throw new Error(`Invalid projectile size: ${size}`);
        }
        if (!Number.isFinite(remainingLifetime) || remainingLifetime <= 0) {
            throw new Error(`Invalid projectile lifetime: ${remainingLifetime}`);
        }
        if (!Number.isFinite(gravity) || gravity < 0) {
            throw new Error(`Invalid projectile gravity: ${gravity}`);
        }

        return {
            size,
            remainingLifetime,
            gravity,
            owner,
        };
    }
}
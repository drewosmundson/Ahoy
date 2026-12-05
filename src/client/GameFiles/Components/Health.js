export class Health {
    static create({ current = 100, max = 100 } = {}) {
        if (!Number.isFinite(current) || !Number.isFinite(max) || max <= 0) {
            throw new Error("Health values must be finite and max health must be positive.");
        }
        return {
            current: Math.max(0, Math.min(max, current)),
            max,
        };
    }
}

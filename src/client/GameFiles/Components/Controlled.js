




export class Controlled {
    /**
     * Creates control settings for an entity.
     * @param {object} [config] - Control options, including movement speed.
     * @returns {{ speed: number }} The validated control component.
     * @throws {Error} If the speed is invalid.
     */
    static create({ speed = 10 } = {}) {
        if (!Number.isFinite(speed) || speed < 0) {
            throw new Error(`Invalid controlled speed: ${speed}`);
        }

        return { speed };
    }
}
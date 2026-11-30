




export class Controlled {
    static create({ speed = 10 } = {}) {
        if (!Number.isFinite(speed) || speed < 0) {
            throw new Error(`Invalid controlled speed: ${speed}`);
        }

        return { speed };
    }
}
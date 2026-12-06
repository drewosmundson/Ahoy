export class Plane {
    /**
     * Creates plane flight settings after validating throttle and flight limits.
     * @param {object} [config] - Initial throttle, speed, and handling settings.
     * @returns {object} The validated plane component.
     * @throws {Error} If a plane setting is invalid.
     */
    static create({
        throttle = 1,
        airspeed = 52,
        maxAirspeed = 52,
        throttleRate = 0.5,
        rollRate = 1.1,
        maxBank = Math.PI / 3,
    } = {}) {
        const values = {
            throttle,
            airspeed,
            maxAirspeed,
            throttleRate,
            rollRate,
            maxBank,
        };

        for (const [name, value] of Object.entries(values)) {
            if (!Number.isFinite(value)) {
                throw new Error(`Invalid plane ${name}: ${value}`);
            }
        }

        if (throttle < 0 || throttle > 1 || airspeed < 0 || maxAirspeed <= 0) {
            throw new Error("Plane throttle must be 0-1 and airspeed must be non-negative");
        }
        if (Object.entries(values).some(([name, value]) =>
            name !== "throttle" && name !== "airspeed" && value < 0
        )) {
            throw new Error("Plane flight parameters cannot be negative");
        }

        return values;
    }
}

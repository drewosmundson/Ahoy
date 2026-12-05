import { DEFAULT_WATER_CONFIG } from "../Constants.js";

export class Water {
    static create(config = {}) {
        return {
            ...DEFAULT_WATER_CONFIG,
            ...config,
        };
    }
}
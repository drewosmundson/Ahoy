import { CONSTANTS } from "../Constants.js";

const { DEFAULT_WATER_CONFIG } = CONSTANTS;

export class Water {
    static create(config = {}) {
        return {
            ...DEFAULT_WATER_CONFIG,
            ...config,
        };
    }
}
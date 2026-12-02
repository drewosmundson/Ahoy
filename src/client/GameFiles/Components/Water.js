
const DEFAULT_WATER_CONFIG = {
    waterLevel: 10,
    waveAmplitude: 0.1,
    waveFrequency: 0.07,
    waveTimeScale: 0.00015,
};

export class Water {
    static create(config = {}) {
        return {
            ...DEFAULT_WATER_CONFIG,
            ...config,
        };
    }
}
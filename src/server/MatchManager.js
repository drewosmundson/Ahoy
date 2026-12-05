import { performance } from "node:perf_hooks";
import { MatchSimulation } from "./MatchSimulation.js";

const TICK_RATE = 60;
const FIXED_DT = 1 / TICK_RATE;
const MAX_FRAME_TIME = 0.25;

export class MatchManager {
    constructor(onSnapshot = () => {}) {
        this.matches = new Map();
        this.onSnapshot = onSnapshot;
        this.timer = null;
        this.previousTime = 0;
        this.accumulator = 0;
    }

    start(code, players) {
        if (this.matches.has(code)) throw new Error(`Match already exists: ${code}`);
        const match = new MatchSimulation(code, players);
        this.matches.set(code, match);
        this.startTicker();
        return match;
    }

    get(code) {
        return this.matches.get(code);
    }

    removePlayer(code, playerId) {
        const match = this.matches.get(code);
        if (!match) return;
        match.removePlayer(playerId);
        if (match.status === "finished") {
            this.publishSnapshot(code, true);
            this.stopTickerIfIdle();
        }
    }

    stop(code) {
        this.matches.delete(code);
        if (this.matches.size === 0) this.stopTicker();
    }

    startTicker() {
        if (this.timer) return;
        this.previousTime = performance.now();
        this.accumulator = 0;
        this.timer = setInterval(() => this.update(), 1000 / TICK_RATE);
        this.timer.unref?.();
    }

    stopTicker() {
        if (!this.timer) return;
        clearInterval(this.timer);
        this.timer = null;
    }

    publishSnapshot(code, full = false) {
        const match = this.matches.get(code);
        if (match) this.onSnapshot(match.createSnapshot(full));
    }

    update() {
        const now = performance.now();
        this.accumulator += Math.min(
            (now - this.previousTime) / 1000,
            MAX_FRAME_TIME
        );
        this.previousTime = now;

        while (this.accumulator >= FIXED_DT) {
            for (const [code, match] of this.matches) {
                if (match.status !== "running") continue;
                match.step(FIXED_DT);
                if (match.status === "finished") {
                    this.publishSnapshot(code, true);
                } else if (match.tickCount % 4 === 0) {
                    this.publishSnapshot(code, match.tickCount % 60 === 0);
                }
            }
            this.accumulator -= FIXED_DT;
        }
        this.stopTickerIfIdle();
    }

    stopTickerIfIdle() {
        if (![...this.matches.values()].some(match => match.status === "running")) {
            this.stopTicker();
        }
    }
}

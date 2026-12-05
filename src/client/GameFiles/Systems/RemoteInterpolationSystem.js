export class RemoteInterpolationSystem {
    constructor(components, matchState) {
        this.matchState = matchState;
    }

    update(dt, worldData) {
        return this.matchState.interpolateRemoteEntities(worldData);
    }
}

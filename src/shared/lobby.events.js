export const LobbyEvents = Object.freeze({
    CREATE: "lobby:create",
    JOIN: "lobby:join",
    LEAVE: "lobby:leave",
    START: "lobby:start",
    STATE: "lobby:state",
    STARTED: "lobby:started",
    ERROR: "lobby:error",
    MATCH_INPUT: "match:input",
    MATCH_SNAPSHOT: "match:snapshot",
    MATCH_ENDED: "match:ended",
});

export const MAX_LOBBY_PLAYERS = 8;
export const MAX_MATCH_ENTITIES = MAX_LOBBY_PLAYERS + 100;
export const MOVEMENT_ACTIONS = Object.freeze([
    "moveForward",
    "moveBackward",
    "moveLeft",
    "moveRight",
]);

export function parsePlayerName(value) {
    if (typeof value !== "string") return null;
    const name = value.trim();
    return name.length > 0 && name.length <= 24 ? name : null;
}

export function parseLobbyCode(value) {
    if (typeof value !== "string") return null;
    const code = value.trim().toUpperCase();
    return /^[A-F0-9]{6}$/.test(code) ? code : null;
}

export function isMatchInput(value) {
    return Number.isSafeInteger(value?.seq) &&
        value.seq > 0 &&
        Array.isArray(value.actions) &&
        value.actions.length <= MOVEMENT_ACTIONS.length &&
        value.actions.every(action => MOVEMENT_ACTIONS.includes(action)) &&
        new Set(value.actions).size === value.actions.length &&
        Number.isFinite(value.aimYaw) &&
        Math.abs(value.aimYaw) <= Math.PI * 4 &&
        Number.isFinite(value.aimPitch) &&
        value.aimPitch >= -Math.PI / 2 &&
        value.aimPitch <= Math.PI / 2 &&
        Number.isSafeInteger(value.fireSeq) &&
        value.fireSeq >= 0;
}

export function isMatchSnapshot(value) {
    if (
        parseLobbyCode(value?.code) === null ||
        !Number.isSafeInteger(value.tick) ||
        value.tick < 0 ||
        !Number.isFinite(value.time) ||
        typeof value.full !== "boolean" ||
        !["running", "finished"].includes(value.status) ||
        !(value.winnerId === null || typeof value.winnerId === "string") ||
        !Array.isArray(value.entities) ||
        value.entities.length > MAX_MATCH_ENTITIES ||
        !Array.isArray(value.removed) ||
        !value.removed.every(Number.isSafeInteger) ||
        !value.acknowledgedInputs ||
        typeof value.acknowledgedInputs !== "object"
    ) {
        return false;
    }

    return Object.values(value.acknowledgedInputs).every(
        seq => Number.isSafeInteger(seq) && seq >= 0
    ) && value.entities.every(isMatchEntity);
}

function isMatchEntity(entity) {
    const finite = value => Number.isFinite(value);
    return Number.isSafeInteger(entity?.netId) &&
        entity.netId >= 0 &&
        ["boat", "projectile"].includes(entity.kind) &&
        (entity.ownerId === null || typeof entity.ownerId === "string") &&
        ["x", "y", "z", "yaw", "pitch", "roll", "vx", "vy", "vz"].every(
            key => finite(entity[key])
        ) &&
        (entity.kind !== "boat" ||
            (finite(entity.health) && finite(entity.maxHealth) &&
                finite(entity.aimYaw) && finite(entity.aimPitch) &&
                finite(entity.cooldownRemaining))) &&
        (entity.kind !== "projectile" ||
            (finite(entity.size) && finite(entity.remainingLifetime) &&
                finite(entity.gravity)));
}

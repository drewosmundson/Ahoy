import {
    isMatchInput,
    isMatchSnapshot,
    LobbyEvents,
    MAX_LOBBY_PLAYERS,
    parseLobbyCode,
    parsePlayerName,
} from "../../shared/lobby.events.js";

const requestValidators = new Map([
    [LobbyEvents.CREATE, data => parsePlayerName(data?.name) !== null],
    [LobbyEvents.JOIN, data =>
        parseLobbyCode(data?.code) !== null && parsePlayerName(data?.name) !== null],
    [LobbyEvents.LEAVE, data => data === null],
    [LobbyEvents.START, data => data === null],
]);

const serverEvents = new Set([
    LobbyEvents.STATE,
    LobbyEvents.STARTED,
    LobbyEvents.ERROR,
    LobbyEvents.MATCH_SNAPSHOT,
    LobbyEvents.MATCH_ENDED,
]);

export class LobbyNetworkBus {
    constructor(socket) {
        this.socket = socket;
        this.listeners = new Map();
        this.handlers = new Map();

        for (const event of serverEvents) {
            const handler = payload => {
                if (!this.isValidServerEvent(event, payload)) {
                    console.error(`Invalid payload received for ${event}.`);
                    return;
                }
                for (const listener of this.listeners.get(event) ?? []) {
                    listener(payload);
                }
            };
            this.handlers.set(event, handler);
            socket.on(event, handler);
        }
    }

    on(event, listener) {
        if (!serverEvents.has(event)) throw new Error(`Unknown server event: ${event}`);
        if (!this.listeners.has(event)) this.listeners.set(event, new Set());
        this.listeners.get(event).add(listener);
        return {
            unsubscribe: () => {
                this.listeners.get(event)?.delete(listener);
            },
        };
    }

    request(event, payload) {
        const validate = requestValidators.get(event);
        if (!validate) throw new Error(`Unknown lobby request: ${event}`);
        if (!validate(payload)) throw new TypeError(`Invalid payload for ${event}.`);

        return new Promise((resolve, reject) => {
            const timeout = setTimeout(() => {
                reject(new Error(`Lobby request timed out: ${event}.`));
            }, 5000);

            this.socket.emit(event, payload, response => {
                clearTimeout(timeout);
                if (!this.isValidResponse(event, response)) {
                    reject(new Error(`Invalid response received for ${event}.`));
                    return;
                }
                resolve(response);
            });
        });
    }

    sendInput(input) {
        if (!isMatchInput(input)) throw new TypeError("Invalid match input.");
        this.socket.volatile.emit(LobbyEvents.MATCH_INPUT, input);
    }

    dispose() {
        for (const [event, handler] of this.handlers) {
            this.socket.off(event, handler);
        }
        this.handlers.clear();
        this.listeners.clear();
    }

    isValidResponse(event, response) {
        if (!response || typeof response.ok !== "boolean") return false;
        if (!response.ok) {
            return typeof response.error?.code === "string" &&
                typeof response.error?.message === "string";
        }
        return event === LobbyEvents.LEAVE || this.isLobbyState(response.lobby);
    }

    isValidServerEvent(event, payload) {
        if (event === LobbyEvents.STATE) return this.isLobbyState(payload);
        if (event === LobbyEvents.STARTED) return parseLobbyCode(payload?.code) !== null;
        if (event === LobbyEvents.MATCH_SNAPSHOT) return isMatchSnapshot(payload);
        if (event === LobbyEvents.MATCH_ENDED) {
            return parseLobbyCode(payload?.code) !== null &&
                (payload.winnerId === null || typeof payload.winnerId === "string");
        }
        return typeof payload?.code === "string" &&
            typeof payload?.message === "string";
    }

    isLobbyState(state) {
        return parseLobbyCode(state?.code) !== null &&
            ["waiting", "running"].includes(state.status) &&
            Array.isArray(state.players) &&
            state.players.length <= MAX_LOBBY_PLAYERS &&
            state.players.every(player =>
                typeof player.id === "string" &&
                parsePlayerName(player.name) !== null &&
                typeof player.isHost === "boolean");
    }
}

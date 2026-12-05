import { randomBytes } from "node:crypto";
import { performance } from "node:perf_hooks";
import {
    LobbyEvents,
    MAX_LOBBY_PLAYERS,
    parseLobbyCode,
    parsePlayerName,
} from "../shared/lobby.events.js";
import { MatchManager } from "./MatchManager.js";

const MIN_INPUT_INTERVAL_MS = 20;
const INPUT_ERROR_INTERVAL_MS = 1000;

export class LobbyManager {
    constructor(io) {
        this.io = io;
        this.lobbies = new Map();
        this.matchManager = new MatchManager(snapshot => {
            const room = this.io.to(snapshot.code);
            if (snapshot.full) room.emit(LobbyEvents.MATCH_SNAPSHOT, snapshot);
            else room.volatile.emit(LobbyEvents.MATCH_SNAPSHOT, snapshot);
            if (snapshot.status === "finished") this.finishMatch(snapshot);
        });
    }

    attach(socket) {
        socket.on(LobbyEvents.CREATE, (data, reply) => this.create(socket, data, reply));
        socket.on(LobbyEvents.JOIN, (data, reply) => this.join(socket, data, reply));
        socket.on(LobbyEvents.LEAVE, (_data, reply) => this.leave(socket, reply));
        socket.on(LobbyEvents.START, (_data, reply) => this.start(socket, reply));
        socket.on(LobbyEvents.MATCH_INPUT, input => this.receiveInput(socket, input));
        socket.on("disconnect", () => this.removePlayer(socket));
    }

    create(socket, data, reply) {
        if (!this.hasReply(socket, reply)) return;
        if (socket.data.lobbyCode) {
            return this.fail(reply, "ALREADY_IN_LOBBY", "Leave your current lobby first.");
        }

        const name = parsePlayerName(data?.name);
        if (!name) return this.fail(reply, "INVALID_NAME", "Enter a name of 1 to 24 characters.");

        const code = this.createCode();
        const lobby = {
            code,
            hostId: socket.id,
            status: "waiting",
            players: new Map([[socket.id, { id: socket.id, name }]]),
        };
        this.lobbies.set(code, lobby);
        socket.data.lobbyCode = code;
        socket.join(code);

        const state = this.getState(lobby);
        this.broadcastState(lobby);
        reply?.({ ok: true, lobby: state });
    }

    join(socket, data, reply) {
        if (!this.hasReply(socket, reply)) return;
        if (socket.data.lobbyCode) {
            return this.fail(reply, "ALREADY_IN_LOBBY", "Leave your current lobby first.");
        }

        const code = parseLobbyCode(data?.code);
        const name = parsePlayerName(data?.name);
        if (!code) return this.fail(reply, "INVALID_CODE", "Enter a valid six-character lobby code.");
        if (!name) return this.fail(reply, "INVALID_NAME", "Enter a name of 1 to 24 characters.");

        const lobby = this.lobbies.get(code);
        if (!lobby) return this.fail(reply, "LOBBY_NOT_FOUND", "That lobby does not exist.");
        if (lobby.status !== "waiting") {
            return this.fail(reply, "MATCH_STARTED", "That match has already started.");
        }
        if (lobby.players.size >= MAX_LOBBY_PLAYERS) {
            return this.fail(reply, "LOBBY_FULL", "That lobby is full.");
        }

        lobby.players.set(socket.id, { id: socket.id, name });
        socket.data.lobbyCode = code;
        socket.join(code);

        const state = this.getState(lobby);
        this.broadcastState(lobby);
        reply?.({ ok: true, lobby: state });
    }

    leave(socket, reply) {
        if (!this.hasReply(socket, reply)) return;
        this.removePlayer(socket);
        reply?.({ ok: true });
    }

    start(socket, reply) {
        if (!this.hasReply(socket, reply)) return;
        const lobby = this.getPlayerLobby(socket);
        if (!lobby) return this.fail(reply, "NOT_IN_LOBBY", "You are not in a lobby.");
        if (lobby.hostId !== socket.id) {
            return this.fail(reply, "NOT_HOST", "Only the host can start the match.");
        }
        if (lobby.status !== "waiting") {
            return this.fail(reply, "MATCH_STARTED", "This match has already started.");
        }

        this.matchManager.start(lobby.code, lobby.players.values());
        lobby.status = "running";
        this.broadcastState(lobby);
        this.io.to(lobby.code).emit(LobbyEvents.STARTED, { code: lobby.code });
        this.matchManager.publishSnapshot(lobby.code, true);
        reply?.({ ok: true, lobby: this.getState(lobby) });
    }

    receiveInput(socket, input) {
        const lobby = this.getPlayerLobby(socket);
        if (!lobby || lobby.status !== "running") {
            return this.inputError(socket, "You are not in an active match.");
        }

        const now = performance.now();
        if (now - (socket.data.lastInputAt ?? 0) < MIN_INPUT_INTERVAL_MS) {
            return this.inputError(socket, "Match input rate exceeded.");
        }
        socket.data.lastInputAt = now;

        const match = this.matchManager.get(lobby.code);
        if (!match) return this.inputError(socket, "The match simulation is unavailable.");
        try {
            match.setPlayerInput(socket.id, input);
        } catch (error) {
            this.inputError(socket, error.message);
        }
    }

    removePlayer(socket) {
        const lobby = this.getPlayerLobby(socket);
        if (!lobby) return;

        lobby.players.delete(socket.id);
        delete socket.data.lobbyCode;
        socket.leave(lobby.code);

        if (lobby.players.size === 0) {
            this.lobbies.delete(lobby.code);
            this.matchManager.stop(lobby.code);
            return;
        }

        if (lobby.hostId === socket.id) {
            lobby.hostId = lobby.players.keys().next().value;
        }
        const wasRunning = lobby.status === "running";
        this.matchManager.removePlayer(lobby.code, socket.id);
        if (wasRunning && lobby.status === "finished") return;
        this.broadcastState(lobby);
    }

    getPlayerLobby(socket) {
        return this.lobbies.get(socket.data.lobbyCode);
    }

    getState(lobby) {
        return {
            code: lobby.code,
            status: lobby.status,
            players: [...lobby.players.values()].map(({ id, name }) => ({
                id,
                name,
                isHost: id === lobby.hostId,
            })),
        };
    }

    broadcastState(lobby) {
        this.io.to(lobby.code).emit(LobbyEvents.STATE, this.getState(lobby));
    }

    finishMatch(snapshot) {
        const lobby = this.lobbies.get(snapshot.code);
        if (!lobby || lobby.status === "finished") return;
        lobby.status = "finished";
        this.broadcastState(lobby);
        this.io.to(snapshot.code).emit(LobbyEvents.MATCH_ENDED, {
            code: snapshot.code,
            winnerId: snapshot.winnerId,
        });
    }

    inputError(socket, message) {
        const now = performance.now();
        if (now - (socket.data.lastInputErrorAt ?? 0) < INPUT_ERROR_INTERVAL_MS) return;
        socket.data.lastInputErrorAt = now;
        socket.emit(LobbyEvents.ERROR, { code: "INVALID_MATCH_INPUT", message });
    }

    hasReply(socket, reply) {
        if (typeof reply === "function") return true;
        socket.emit(LobbyEvents.ERROR, {
            code: "ACK_REQUIRED",
            message: "Lobby requests require an acknowledgement callback.",
        });
        return false;
    }

    createCode() {
        let code;
        do {
            code = randomBytes(3).toString("hex").toUpperCase();
        } while (this.lobbies.has(code));
        return code;
    }

    fail(reply, code, message) {
        reply({ ok: false, error: { code, message } });
    }
}

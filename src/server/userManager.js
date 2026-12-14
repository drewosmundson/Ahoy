import { Host } from "./Lobbies/Host.js"
import { Participant } from "./Lobbies/Participant.js"
import { MMO } from "./Lobbies/MMO"

const SOCKET_STATE = {
    IDLE:        "idle",
    MMO:         "mmo",
    PARTICIPANT: "participant",
    HOST:        "host",
}

export class UserManager {
    constructor(io) {
        this.activeSockets    = new Map();
        this.hostManager        = new Host(io);
        this.participantManager = new Participant(io);
        this.mmoManager         = new MMO(io);
    }

    initalizeUser(socket){
        this.activeSockets.set(socket, SOCKET_STATE.IDLE);
        this.setListeners(socket);
    }

    removeUser(socket) {
        this.activeSockets.delete(socket);
    }

    setListeners(socket){
        socket.on('disconnect', () => {
            console.log('Client left:', socket.id);
        });

        socket.on("CreateLobby", () => {
            this.activeSockets.set(socket, SOCKET_STATE.HOST);
            this.hostManager.addUser(this.activeSockets.get(socket));
        });

        socket.on("JoinLobby", () => {
            this.activeSockets.set(socket, SOCKET_STATE.PARTICIPANT);
            this.participantManager.addUser(this.activeSockets.get(socket));
        });

        socket.on("JoinMMO", () => {
            this.activeSockets.set(socket, SOCKET_STATE.MMO);
            this.mmoManager.addUser(this.activeSockets.get(socket));
        });

        socket.on("LeftLobby", () => {
            this.activeSockets.set(socket, SOCKET_STATE.IDLE);
        });
    }
}
import { Room } from "./Lobbies/Host.js"
import { MMO } from "./Lobbies/MMO"


const SOCKET_STATE = {
    IDLE:        "idle",
    MMO:         "mmo",
    PARTICIPANT: "participant",
    HOST:        "host",
}




const SOCKET_EVENTS = {
    DISCONNECT:   "disconnect",
    CREATE_LOBBY: "create-lobby",
    JOIN_LOBBY:   "join-lobby",
    JOIN_MMO:     "join-mmo",
}


export class UserBucket {
    constructor(io) {
        this.activeSockets      = new Map();
        this.lobbyManager       = new LobbyManager(io);
        this.mmoManager         = new MMOManager(io);
    }

    initalizeUser(socket){
        this.activeSockets.set(socket, SOCKET_STATE.IDLE);
        this.setBasicListeners(socket);
    }

    removeUser(socket) {
        this.activeSockets.delete(socket);
    }

    removeListeners(socket) {

        
    }

    setBasicSocketListeners(socket){
        socket.on('disconnect', () => {
            console.log('Client left:', socket.id);
        });

        socket.on("CreateLobby", () => {
            this.activeSockets.set(socket, SOCKET_STATE.HOST)
        });

        socket.on("JoinLobby", () => {
            this.activeSockets.set(socket, SOCKET_STATE.PARTICIPANT)
        });

        socket.on("JoinMMO", () => {
            this.activeSockets.set(socket, SOCKET_STATE.MMO)
        });
    }


    setHostListeners(socket) {
        socket.on("createRoom", () => {
            const host = socket.id
            this.createRoom({ host })
            socket.emit("roomCreatedAwaitingHeightmap")
        });
        
    
    }

    setParticipantListeners() {
        socket.on("

    }

    setMMOlisteners() {


    }
    
    
    
    
    
    
}
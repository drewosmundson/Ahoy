


import { Host } from "./Lobbies/Host.js"
import { Participant } from "./Lobbies/Participant.js"
import { MMO } from "./Lobbies/MMO"


export class UserManager {
    constructor(io) {
        this.activeSockets = new Map()
    }

    addUser(socket){
        this.activeSockets.set(socket, 0)
        this.setListeners(socket)
    }


    setListeners(socket){
        socket.on('disconnect', () => {
            console.log('Client left:', socket.id)
            this.activeSockets.delete(socket)
        });

        socket.on("CreateLobby", () => {

        });

        socket.on("JoinLobby", () => {

        });

        socket.on("JoinMMO", () => {
            this.activeSockets.set(socket, "MMO") 
        });

        socket.on("LeftLobby", () => {
            this.activeSockets.set(socket, "idle")
        });
    }
}
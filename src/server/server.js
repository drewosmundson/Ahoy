import express from "express";
import http from "node:http";
import { Server } from "socket.io";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { LobbyManager } from "./LobbyManager.js";

const PORT = process.env.PORT || 3000;
const __dirname = path.dirname(fileURLToPath(import.meta.url));

export function createServer() {
    const app = express();
    const server = http.createServer(app);
    const io = new Server(server);
    const lobbyManager = new LobbyManager(io);

    app.use(express.static(path.join(__dirname, "../../public")));
    app.use("/client", express.static(path.join(__dirname, "../client")));
    app.use("/shared", express.static(path.join(__dirname, "../shared")));

    io.on("connection", socket => {
        lobbyManager.attach(socket);
    });

    return { app, server, io, lobbyManager };
}

const isMain = process.argv[1] &&
    path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isMain) {
    const { server } = createServer();
    server.on("error", err => {
        console.error("HTTP SERVER ERROR", err);
        process.exit(1);
    });
    server.listen(PORT, () => console.log(`Server running on port ${PORT}`));
}

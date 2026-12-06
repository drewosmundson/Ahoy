
import { WorldData } from "./WorldData.js"
import { LocalEventBus, NetworkEventBus } from './EventBus.js';
import { createEventBuffers } from './EventBuffer.js';


const FIXED_DT                   = 1/60
const MILLISECONDS_TO_SECONDS    = 0.001
const MAXIMUM_ALLOWED_FRAME_TIME = 0.25



const loop = new GameLoop(
    (dt) => gameServer.simulation(dt, gameServer.worldData),
    FIXED_DT
);

loop.start();




class GameLoop {
    constructor(update, dt) {
        this.update = update;
        this.dt = dt;

        this.running = false;
        this.timer = null;
    }

    start() {
        if (this.running) return;

        this.running = true;

        this.lastTime = performance.now();
        this.accumulator = 0;

        this.tick();
    }

    tick() {
        if (!this.running) return;

        const currentTime = performance.now();

        const frameTime = Math.min(
            (currentTime - this.lastTime) / 1000,
            MAXIMUM_ALLOWED_FRAME_TIME
        );

        this.lastTime = currentTime;
        this.accumulator += frameTime;

        while (this.accumulator >= this.dt) {
            this.update(this.dt);
            this.accumulator -= this.dt;
        }

        this.timer = setTimeout(() => this.tick(), 1);
    }

    stop() {
        this.running = false;
        clearTimeout(this.timer);
    }
}


class AuthoritativeEngine {
    setup(Game, socket = null) {
        // ============ Components and Entity initalization =========
        //  Components are where they can be filtered by the system that require them. 
        //  WorldData is updated on each game tick by systems
        this.worldData = new WorldData(Game.Components);
        // ===========================================================
        
        const events = Object.values(Game.Events);

        const simulationLocalBus = new LocalEventBus(events);                   // Intra-process bus for events in the same process like mouse and keyboard
        const simulationNetworkBus = new NetworkEventBus(socket, events);       // Inter-process bus for events to and from the server

        // ============ Interfaces =================================
        //  keyboard, mouse, network, touch, gamepad, browser etc.
        this.networkInterfaces    = Game.NetworkInterfaces.map(Interface => new Interface(simulationNetworkBus, canvas));
        // ==========================================================

        // ============ Event Buffers ==============================
        //  Event buffers take an event bus and store a history of events with timestamps to be polled each game tick.
        //  simulation Buffer's purpose is when event triggered and its result must wait for the game loop to reach its next tick 
        //  NetworkBuffers's purpose is when events arrive from the server out of sync with the game loop or out of order.
        //  These are the input that game systems read from so that systems produce can a change that the world data will apply at once 
        this.simulationLocalEventBuffer   = createEventBuffers(simulationLocalBus);       // keydowns buffer
        this.simulationNetworkEventBuffer = createEventBuffers(simulationNetworkBus);     // server updates buffer
        // ==========================================================

        // ========= Systems =========================================
        //  Systems act on the new information polled from buffers sent by interfaces and current world data
        //  They calculate and return the delta change for world data to apply changes to after they are updated
        this.authoritativeSystems = GameServer.AuthoritativeSystems.map(System => new System(Game.Components));
        this.networkSystems    = Game.NetworkSystems.map(System => new System(Game.Components));
        // ==========================================================

    }


    start(lobbyData = null) {
        const changes = [];

        for (const system of this.simulationSystems) {
            changes.push(...(system.start?.(lobbyData) ?? []));
        }

        this.worldData.apply(changes)

        window.dispatchEvent(new Event("resize"));
        this.previousTime = null;
        this.accumulator = 0;

        const time = performance.now()

        this.gameLoop(time)
    }


    gameLoop(time) {
        // ============ Game update loop =============================
        //  world data manipulation
        const timeInSeconds = time * MILLISECONDS_TO_SECONDS;

        if (this.previousTime === null) {
            this.previousTime = timeInSeconds;
            return;
        }
        const frameTime = Math.min(
            timeInSeconds - this.previousTime,
            MAXIMUM_ALLOWED_FRAME_TIME
        );

        this.previousTime = timeInSeconds;
        this.accumulator += frameTime;

        // Simulation loop called 0, 1 or mulitple times per amimation frame request
        while (this.accumulator >= FIXED_DT) {
            this.simulation(FIXED_DT, this.worldData);
            this.accumulator -= FIXED_DT;
        }
    };



    simulation(dt, worldData) {
        const changes = [];
        const timestamp = performance.now()
        
        // Keyboard Input / ai brain / Collison
        const simulationEvents = this.simulationLocalEventBuffer.poll();
        for (const system of this.simulationSystems) {
            changes.push(...(system.update?.(dt, worldData, simulationEvents) ?? []));
        }

        for (const networkInterface of this.networkInterfaces) {
            networkInterface?.send(timestamp, changes.filter(change => change.component));
        }

        // Network Input / reconciliation
        const networkEvents = this.simulationNetworkEventBuffer.poll();
        for (const system of this.networkSystems) {
            changes.push(...(system.update?.(dt, worldData, networkEvents) ?? []));
        }

        worldData.apply(changes)
    }
}










// ---- Imports ----
import express from 'express';
import http from 'http';
import { Server } from 'socket.io';
import path from 'path';
import { fileURLToPath } from 'url';
import { act } from "react";


const PORT = process.env.PORT || 3000;

const app = express();
const server = http.createServer(app);
const io = new Server(server);

// Implement once domain aquired
// const io = new Server(server, {cors: { origin: ['https://ahoy.io'] }});

server.on('error', (err) => {
    console.error('HTTP SERVER ERROR');
    console.error(err);
    process.exit(1);
});

// Start server
server.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});

// Serve static files
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
app.use(express.static(path.join(__dirname, '../../public')));
app.use('/client', express.static(path.join(__dirname, '../client')));
app.use('/shared', express.static(path.join(__dirname, '../shared')));


const activeSockets = new Map()

function validateSocket(socket){
    if (activeSockets.get(newSocket)) {
        return false;
    }

    // check not spamming
    // if (){}
    return true
}



function addSocket(newSocket){
    // adds socket to the map to be tracked for deletion later the 0
    activeSockets.set(newSocket, 0)
}







io.on('connection', (socket) => {


    addSocket(socket)

    if(!validateSocket(socket)){


        console.log(socketConnectionErrors)
    }

    console.log('Client connected:', socket.id);
    socket.on('disconnect', () => console.log('Client left:', socket.id));



    socket.on()

});







class Lobby {





}

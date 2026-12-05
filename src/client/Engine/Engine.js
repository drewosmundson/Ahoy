import WorldData from "./WorldData.js"

import { LocalEventBus, NetworkEventBus } from './EventBus.js';
import { createEventBuffers } from './EventBuffer.js';


const FIXED_DT                   = 1/60
const MILLISECONDS_TO_SECONDS    = 0.001
const MAXIMUM_ALLOWED_FRAME_TIME = 0.25

export class Engine {
    setup(Game, canvas, GraphicsContext, socket = null) {
        // ============ Components and Entity initalization =========
        //  Components are where they can be filtered by the system that require them. 
        //  WorldData is updated on each game tick by systems
        this.worldData = new WorldData(Game.Components);
        // ===========================================================
        
        const events = Object.values(Game.Events);

        const simulationLocalBus = new LocalEventBus(events);                   // Intra-process bus for events in the same process like mouse and keyboard
        const simulationNetworkBus = new NetworkEventBus(socket, events);       // Inter-process bus for events to and from the server
        const frameLocalBus = new LocalEventBus(events);

        // ============ Interfaces =================================
        //  keyboard, mouse, network, touch, gamepad, browser etc.
        this.simulationInterfaces = Game.SimulationInterfaces.map(Interface => new Interface(simulationLocalBus, canvas));
        this.networkInterfaces    = Game.NetworkInterfaces.map(Interface => new Interface(simulationNetworkBus, canvas));
        this.frameInterfaces      = Game.FrameInterfaces.map(Interface => new Interface(frameLocalBus, canvas));
        // ==========================================================

        // ============ Event Buffers ==============================
        //  Event buffers take an event bus and store a history of events with timestamps to be polled each game tick.
        //  simulation Buffer's purpose is when event triggered and its result must wait for the game loop to reach its next tick 
        //  NetworkBuffers's purpose is when events arrive from the server out of sync with the game loop or out of order.
        //  These are the input that game systems read from so that systems produce can a change that the world data will apply at once 
        this.simulationLocalEventBuffer   = createEventBuffers(simulationLocalBus);       // keydowns buffer
        this.simulationNetworkEventBuffer = createEventBuffers(simulationNetworkBus);     // server updates buffer
        this.frameEventBuffer             = createEventBuffers(frameLocalBus);            // takes dom input and reads once per AFr frame
        // ==========================================================

        // ========= Systems =========================================
        //  Systems act on the new information polled from buffers sent by interfaces and current world data
        //  They calculate and return the delta change for world data to apply changes to after they are updated
        this.simulationSystems = Game.SimulationSystems.map(System => new System(Game.Components));
        this.networkSystems    = Game.NetworkSystems.map(System => new System(Game.Components));
        this.frameSystems      = Game.FrameSystems.map(System => new System(Game.Components));
        // ==========================================================

        this.graphics = new GraphicsContext(canvas);

        // ======= Engine Services ===================================
        //  Services hold the actual rendering and graphics libray.
        //  They read from world data and actually display the data on the screen.
        //  They do not manipulate world data. These are read only
        this.services = Game.Services.map(Service => new Service(this.graphics, this.worldData));
        // ===========================================================

        // this.game = Game;
        // this.buses = [simulationLocalBus, simulationNetworkBus, frameLocalBus, syncLocalBus];
        // this.syncInterfaces        = Game.SyncInterfaces.map(Interface => new Interface(syncLocalBus));
        // this.syncSystems = Game.SyncSystems.map(SyncEvent => new SyncEvent(syncLocalBus, this.worldData))
    }


    start(lobbyData = null) {
        const changes = [];

        for (const system of this.simulationSystems) {
            changes.push(...(system.start?.(lobbyData) ?? []));
        }

        for (const system of this.frameSystems) {
            changes.push(...(system.start?.(lobbyData) ?? []));
        }
        
        this.worldData.apply(changes)

        window.dispatchEvent(new Event("resize"));
        this.previousTime = null;
        this.accumulator = 0;

        for (const service of this.services) {
            service.start?.(this.worldData);
        }


        this.graphics.setAnimationLoop(this.animationLoop);
    }


    animationLoop = (time) => {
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
    
        // Presentation loop called every Animation Frame request. Updates every frame. This is for items like camera movement 
        this.presentation(frameTime, this.worldData);
        // ============================================================


        // ======== Graphics Context updates ========================== 
        // Update scene / camera / audio and other three objects if using this Three libray
        for (const service of this.services) {
            service.update?.(this.worldData);
        }
        // Render with the latest camera position and orientation.
        this.graphics.draw();
        // =============================================================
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



    presentation(dt, worldData) {
        const changes = [];

        const frameEvents = this.frameEventBuffer.poll();
        for (const system of this.frameSystems) {
            changes.push(...(system.update(dt, worldData, frameEvents) ?? []));
        }

        worldData.apply(changes);
    }


    // temp stop pause resume methods
    stop()   {
        this.graphics?.setAnimationLoop(null);
    }
    pause()  {
        this.graphics?.setAnimationLoop(null);
    }
    resume() { 
        this.previousTime = null;
        this.graphics.setAnimationLoop(this.animationLoop);
    }

    destroy() {
        this.stop();
        this.services?.forEach(service => service.dispose?.());
        [
            this.simulationInterfaces,
            this.networkInterfaces,
            this.frameInterfaces,
        ].forEach(interfaces => interfaces?.forEach(inputInterface => inputInterface.dispose?.()));
        this.simulationLocalEventBuffer?.dispose();
        this.simulationNetworkEventBuffer?.dispose();
        this.frameEventBuffer?.dispose();
        this.graphics?.dispose();
    }

    initalizationLog(Game, canvas, socket, GraphicsContext) {
        console.log(
            "\n == == == == ==", 
            "\nComponents: ",            Game.Components,

            "\nEvents: ",                Game.Events,

            "\nSimulation Systems: ",    Game.SimulationSystems.map(s => s.name),
            "\nSimulation Interfaces: ", Game.SimulationInterfaces.map(s => s.name),

            "\nNetwork Systems: ",       Game.NetworkInterfaces.map(s => s.name),
            "\nNetwork Interfaces: ",    Game.NetworkSystems.map(s => s.name),

            "\nFrame Systems: ",         Game.FrameInterfaces.map(s => s.name),
            "\nFrame Interfaces: ",      Game.FrameSystems.map(s => s.name),
            
            "\nsocket: ",                socket,

            "\nCanvas: ",                canvas,

            "\nGrapicsContex",           GraphicsContext,
            "\n == == == == ==", 
        );
    }
}


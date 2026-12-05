

// grab DOM
// wire modules together
// start navigation
// start socket layer

// Dependancy singleton factories
import { createNavigation } from "./App/utils.navigation.js";
import { createDom } from "./App/utils.dom.js";
import { createUi } from "./App/utils.ui.js"
import { createSubscriptionRegister } from "./App/utils.subscriptions.js";

// Page/feature module archetecture. 
import { singleplayer } from "./App/page.singleplayer.js"
import { host } from "./App/page.host.js"
import { participant } from "./App/page.participant.js";
import { mmo } from "./App/page.mmo.js"

// Game Engine
import { Engine } from "./Engine/Engine.js";
import { LobbyNetworkBus } from "./Engine/LobbyNetworkBus.js";
import { LobbyEvents } from "../shared/lobby.events.js";
import { MultiplayerClientState } from "./MultiplayerClientState.js";
import { createMultiplayerGame } from "./MultiplayerGame.js";

// Playable Games 
import { GraphicsContext } from "./Graphics/Graphics.js";

import { Template } from "./GameFiles/Template.js"

const games  = {
    Template
}


document.addEventListener('DOMContentLoaded', () => {
    const socket   = io();
    const lobbyBus = new LobbyNetworkBus(socket);
    const dom      = createDom();
    const navigate = createNavigation(dom);
    const ui       = createUi(dom);
    const subscriptionRegister = createSubscriptionRegister()
    let multiplayerEngine = null;
    let multiplayerState = null;

    function startMultiplayer(code) {
        multiplayerState?.dispose();
        multiplayerEngine?.destroy();

        multiplayerState = new MultiplayerClientState(
            lobbyBus,
            code,
            socket.id,
            won => window.alert(won ? "Victory!" : "Match over.")
        );
        multiplayerEngine = new Engine();
        multiplayerEngine.setup(
            createMultiplayerGame(multiplayerState),
            dom.canvas.game,
            GraphicsContext
        );
        multiplayerState.bindWorld(multiplayerEngine.worldData);
        navigate.toScreen(dom.screens.game);
        multiplayerEngine.start();
    }

    // This creates a shared context for each feature
    const context = {
        dom,
        navigate,
        ui,
        lobbyBus,
        startMultiplayer,
        subscriptionRegister,
        GraphicsContext,
        Engine,
        games,
    };
    
    socket.on('connect', () => {
        console.log('Socket connected:', socket.id);
    });

    socket.on('connect_error', (err) => {
        console.error('Socket connect error:', err.message);
        navigate.toScreen(dom.screens.singleplayer);
    });

    socket.on('disconnect', (reason) => {
        console.warn('Socket disconnected:', reason);
    });
    lobbyBus.on(LobbyEvents.ERROR, ({ message } = {}) => {
        window.alert(message || "Unable to complete lobby request.");
    });
    // As this grows, it may be worth initializing only the
    // event listeners required by for the active features.
    // For now this is fine since each feature only has about 3 listeners.
    [singleplayer, host, participant, mmo]
        .map(feature => feature(context))
        .forEach(feature => { 
            feature.initEventListeners();
            // feature.otherFunction(); 
    });
});





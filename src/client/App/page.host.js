import { LobbyEvents } from "../../shared/lobby.events.js";

export function host({ dom, navigate, ui, lobbyBus, startMultiplayer }) {
    let active = false;
    let lobbyCode = null;

    return { initEventListeners };

    function initEventListeners() {
        lobbyBus.on(LobbyEvents.STATE, handleLobbyState);
        lobbyBus.on(LobbyEvents.STARTED, handleMatchStarted);
        dom.buttons.mainToLobbyCreate?.addEventListener("click", () => {
            navigate.toScreen(dom.screens.lobbyCreate);
        });
        dom.buttons.lobbyCreate?.addEventListener("click", createLobby);
        dom.buttons.lobbyStart?.addEventListener("click", startMatch);
        dom.buttons.hostLeave?.addEventListener("click", leaveLobby);
    }

    async function createLobby() {
        const name = dom.inputs.hostName.value.trim() || "Captain";
        try {
            const response = await lobbyBus.request(LobbyEvents.CREATE, { name });
            if (!response?.ok) return showError(response);
            active = true;
            applyLobbyState(response.lobby);
            navigate.toScreen(dom.screens.lobbyHost);
        } catch (error) {
            showError({ error: { message: error.message } });
        }
    }

    async function startMatch() {
        try {
            const response = await lobbyBus.request(LobbyEvents.START, null);
            if (!response?.ok) showError(response);
        } catch (error) {
            showError({ error: { message: error.message } });
        }
    }

    function leaveLobby() {
        lobbyBus.request(LobbyEvents.LEAVE, null).catch(error => {
            showError({ error: { message: error.message } });
        });
        active = false;
        lobbyCode = null;
        navigate.toScreen(dom.screens.mainMenu);
    }

    function handleLobbyState(state) {
        if (!active || state.code !== lobbyCode) return;
        applyLobbyState(state);
    }

    function handleMatchStarted(match) {
        if (active && match.code === lobbyCode) {
            startMultiplayer(match.code);
        }
    }

    function applyLobbyState(state) {
        lobbyCode = state.code;
        ui.updateLobbyCodeDisplay(state.code);
        ui.updatePlayerList(state.players);
    }

    function showError(response) {
        window.alert(response?.error?.message || "Unable to complete lobby request.");
    }
}

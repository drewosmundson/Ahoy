import { LobbyEvents } from "../../shared/lobby.events.js";

export function participant({ dom, navigate, ui, lobbyBus, startMultiplayer }) {
    let active = false;
    let lobbyCode = null;

    return { initEventListeners };

    function initEventListeners() {
        lobbyBus.on(LobbyEvents.STATE, handleLobbyState);
        lobbyBus.on(LobbyEvents.STARTED, handleMatchStarted);
        dom.buttons.mainToLobbyJoin?.addEventListener("click", () => {
            navigate.toScreen(dom.screens.lobbyJoin);
        });
        dom.buttons.lobbyJoin?.addEventListener("click", joinLobby);
        dom.buttons.participantLeave?.addEventListener("click", leaveLobby);
    }

    async function joinLobby() {
        const name = dom.inputs.participantName.value.trim() || "Captain";
        const code = dom.inputs.lobbyCode.value.trim();
        try {
            const response = await lobbyBus.request(LobbyEvents.JOIN, { code, name });
            if (!response?.ok) return showError(response);
            active = true;
            applyLobbyState(response.lobby);
            navigate.toScreen(dom.screens.lobbyParticipant);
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

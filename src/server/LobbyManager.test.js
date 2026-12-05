import assert from "node:assert/strict";
import { test } from "node:test";
import { io as connect } from "socket.io-client";
import { isMatchSnapshot, LobbyEvents } from "../shared/lobby.events.js";
import { createServer } from "./server.js";

test("lobby create, join, host-only start, and disconnect cleanup", async t => {
    const { server, io, lobbyManager } = createServer();
    const clients = [];

    await new Promise((resolve, reject) => {
        server.once("error", reject);
        server.listen(0, "127.0.0.1", resolve);
    });

    const address = server.address();
    const baseUrl = `http://127.0.0.1:${address.port}`;
    const connectClient = async () => {
        const client = connect(baseUrl, {
            transports: ["websocket"],
            reconnection: false,
        });
        clients.push(client);
        await new Promise((resolve, reject) => {
            client.once("connect", resolve);
            client.once("connect_error", reject);
        });
        return client;
    };

    const request = (client, event, data) =>
        new Promise(resolve => client.emit(event, data, resolve));
    const waitForEvent = (client, event) =>
        new Promise(resolve => client.once(event, resolve));

    t.after(async () => {
        clients.forEach(client => client.disconnect());
        await new Promise(resolve => io.close(resolve));
    });

    assert.equal((await fetch(baseUrl)).status, 200);
    assert.equal((await fetch(`${baseUrl}/shared/lobby.events.js`)).status, 200);

    const host = await connectClient();
    const participant = await connectClient();

    const invalidName = await request(host, LobbyEvents.CREATE, { name: " " });
    assert.equal(invalidName.error.code, "INVALID_NAME");

    const created = await request(host, LobbyEvents.CREATE, { name: "Host" });
    assert.equal(created.ok, true);
    assert.match(created.lobby.code, /^[A-F0-9]{6}$/);
    assert.equal(created.lobby.players[0].isHost, true);

    const invalidCode = await request(participant, LobbyEvents.JOIN, {
        code: "invalid",
        name: "Guest",
    });
    assert.equal(invalidCode.error.code, "INVALID_CODE");

    const joined = await request(participant, LobbyEvents.JOIN, {
        code: created.lobby.code.toLowerCase(),
        name: "Guest",
    });
    assert.equal(joined.ok, true);
    assert.equal(joined.lobby.players.length, 2);

    const deniedStart = await request(participant, LobbyEvents.START, null);
    assert.equal(deniedStart.error.code, "NOT_HOST");

    const startedEvent = waitForEvent(participant, LobbyEvents.STARTED);
    const initialSnapshotEvent = waitForEvent(host, LobbyEvents.MATCH_SNAPSHOT);
    const started = await request(host, LobbyEvents.START, null);
    assert.equal(started.ok, true);
    assert.equal(started.lobby.status, "running");
    assert.equal((await startedEvent).code, created.lobby.code);
    const initialSnapshot = await initialSnapshotEvent;
    assert.equal(isMatchSnapshot(initialSnapshot), true);
    assert.equal(initialSnapshot.full, true);
    assert.equal(initialSnapshot.entities.length, 2);

    const match = lobbyManager.matchManager.get(created.lobby.code);
    assert.ok(match);
    const hostEntity = match.playerEntities.get(host.id);
    assert.equal(match.worldData.getComponent(hostEntity, "Boat").size, 1);
    assert.throws(() => match.worldData.getFirstEntityWithComponent("CameraState"));
    assert.throws(() => match.worldData.getFirstEntityWithComponent("AudioSettings"));
    assert.throws(() => match.setPlayerInput(host.id, {
        seq: 1,
        actions: ["teleport"],
        aimYaw: 0,
        aimPitch: 0,
        fireSeq: 0,
    }), /Invalid player input/);
    const movementSnapshot = waitForEvent(host, LobbyEvents.MATCH_SNAPSHOT);
    host.emit(LobbyEvents.MATCH_INPUT, {
        seq: 1,
        actions: ["moveForward"],
        aimYaw: 0,
        aimPitch: 0,
        fireSeq: 0,
    });
    await movementSnapshot;
    assert.ok(match.tickCount > 0);
    assert.ok(match.worldData.getComponent(hostEntity, "Position").z > 0);

    const guestEntity = match.playerEntities.get(participant.id);
    match.worldData.apply([{
        type: "updateEntityComponents",
        entity: guestEntity,
        components: { Position: { x: 0, y: 40, z: 10, yaw: 0, pitch: 0, roll: 0 } },
    }]);
    host.emit(LobbyEvents.MATCH_INPUT, {
        seq: 2,
        actions: [],
        aimYaw: 0,
        aimPitch: 0,
        fireSeq: 1,
    });
    await new Promise(resolve => setTimeout(resolve, 250));
    assert.equal(match.worldData.getComponent(guestEntity, "Health").current, 75);

    const lateJoin = await request(await connectClient(), LobbyEvents.JOIN, {
        code: created.lobby.code,
        name: "Late",
    });
    assert.equal(lateJoin.error.code, "MATCH_STARTED");

    const stateAfterDisconnect = waitForEvent(participant, LobbyEvents.STATE);
    host.disconnect();
    const updatedState = await stateAfterDisconnect;
    assert.equal(updatedState.players.length, 1);
    assert.equal(updatedState.players[0].isHost, true);
    assert.equal(match.playerEntities.has(host.id), false);

    await request(participant, LobbyEvents.LEAVE, null);
    assert.equal(lobbyManager.matchManager.matches.size, 0);
    assert.equal(lobbyManager.matchManager.timer, null);
});

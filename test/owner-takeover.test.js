import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DominoRoom } from "../src/worker.js";
import { electSuccessor, parseClientMessage, routeDecision, snapshotDecision, OWNER_GRACE_MS } from "../src/room-core.js";

const sleep = ms => new Promise(r => setTimeout(r, ms));
function fakeSocket(attachment) {
  return { attachment, sent: [], closed: null,
    deserializeAttachment() { return this.attachment; },
    serializeAttachment(v) { this.attachment = v; },
    send(raw) { this.sent.push(JSON.parse(raw)); },
    close(code) { this.closed = code; } };
}
function fakeRoom(delayMs = 0) {
  const store = new Map(), sockets = [], alarms = [];
  const pause = async () => { if (delayMs) await sleep(delayMs); };
  const ctx = { storage: {
      get: async k => { await pause(); return store.get(k); },
      put: async (k, v) => { await pause(); store.set(k, v); },
      delete: async k => store.delete(k),
      setAlarm: async at => alarms.push(at),
      deleteAll: async () => store.clear() },
    getWebSockets: () => sockets,
    acceptWebSocket: ws => sockets.push(ws) };
  return { room: new DominoRoom(ctx, {}), store, sockets, alarms };
}
let pairServer = null;
const RealResponse = globalThis.Response;
globalThis.Response = class extends RealResponse {
  constructor(body, init) {
    if (init && init.status === 101) { super(null, { status: 200 }); Object.defineProperty(this, "status", { value: 101 }); return; }
    super(body, init);
  }
};
globalThis.WebSocketPair = class {
  constructor() { this[0] = {}; this[1] = fakeSocket(null); pairServer = this[1]; }
};
async function claim(room, code = "123456") {
  const res = await room.fetch(new Request("https://room.internal/internal/claim",
    { method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({ code }) }));
  assert.equal(res.status, 200);
  return (await res.json()).ownerToken;
}
async function join(room, { name, token = "", device = "", code = "123456" }) {
  const url = "https://x/ws?proto=2&code=" + code + "&name=" + encodeURIComponent(name) +
    (token ? "&token=" + token : "") + (device ? "&device=" + device : "");
  const res = await room.fetch(new Request(url, { headers: { Upgrade: "websocket" } }));
  assert.equal(res.status, 101, name);
  const ws = pairServer;
  const me = ws.sent.find(m => m.cmd === "ME");
  return { ws, me, id: me.data.id, token: me.reconnectToken };
}
const snapMsg = (epoch, snapSeq, snapshot) =>
  JSON.stringify({ cmd: "SNAPSHOT", epoch, snapSeq, snapshot });
const tableSnap = (owner, guest, viewer) => ({
  v: 1, snapSeq: 1, mode: "2p", lobby: false, started: true,
  controllerId: guest, choices: { [owner]: "player", [guest]: "player", [viewer]: "viewer" },
  seatedIds: [owner, guest], playerIds: [owner, guest],
  graceDeadlines: {}, redealDeadline: null,
  mp: { mode: "2p", revision: 7, phase: "playing", openReadyAt: 123456,
    hands: [[[6, 6]], [[5, 5]]], boneyard: [[1, 1]] } });

test("election: controller first, then join order, viewers never", () => {
  const base = { connectedIds: ["old", "viewer", "b", "a"],
    joinSeq: { viewer: 1, a: 2, b: 3 }, oldOwnerId: "old" };
  assert.equal(electSuccessor({ ...base, snapshot:
    { controllerId: "b", seatedIds: ["old", "a", "b"], playerIds: ["a", "b"] } }), "b");
  assert.equal(electSuccessor({ ...base, snapshot:
    { controllerId: "viewer", seatedIds: ["old", "a", "b"], playerIds: ["a", "b"] } }), "a");
  assert.equal(electSuccessor({ ...base, connectedIds: ["old", "viewer"], snapshot:
    { controllerId: "viewer", seatedIds: ["old"], playerIds: [], viewerIds: ["viewer"] } }), null);
  assert.equal(electSuccessor({ ...base, snapshot: null }), "viewer",
    "no snapshot yet: earliest guest takes a fresh lobby");
});

test("epoch fencing rejects stale owner and stale intents", () => {
  const old = { id: "old" }, guest = { id: "guest" };
  assert.equal(routeDecision({ sender: old, recipients: ["guest"], ownerId: "new",
    ownerEpoch: 2, data: { type: "STATE", ownerEpoch: 1, state: { hand: null } } }).error,
    "owner_only");
  assert.equal(routeDecision({ sender: { id: "new" }, recipients: ["guest"], ownerId: "new",
    ownerEpoch: 2, data: { type: "STATE", ownerEpoch: 1, state: { hand: null } } }).error,
    "stale_epoch");
  assert.equal(routeDecision({ sender: guest, recipients: ["new"], ownerId: "new",
    ownerEpoch: 2, data: { type: "INTENT", ownerId: "old", ownerEpoch: 1 } }).error,
    "stale_owner");
  assert.deepEqual(routeDecision({ sender: guest, recipients: ["old"], ownerId: "new",
    ownerEpoch: 2, data: { type: "INTENT", ownerId: "new", ownerEpoch: 2 } }),
    { ok: true, recipients: ["new"] });
  assert.equal(snapshotDecision({ senderId: "guest", ownerId: "new", ownerEpoch: 2,
    msg: { epoch: 2, snapSeq: 9 }, existing: null }).ok, false);
  assert.equal(snapshotDecision({ senderId: "new", ownerId: "new", ownerEpoch: 2,
    msg: { epoch: 2, snapSeq: 3, snapshot: { snapSeq: 3, mp: { revision: 1 } } },
    existing: { epoch: 2, snapSeq: 3, snapshot: { snapSeq: 3, mp: { revision: 2 } } } }).error,
    "stale_snapshot", "same sequence, different content");
  assert.equal(snapshotDecision({ senderId: "new", ownerId: "new", ownerEpoch: 2,
    msg: { epoch: 2, snapSeq: 2, snapshot: { snapSeq: 2 } },
    existing: { epoch: 1, snapSeq: 5, snapshot: { snapSeq: 5 } } }).error,
    "stale_snapshot", "sequence is monotonic across epochs");
  assert.deepEqual(snapshotDecision({ senderId: "new", ownerId: "new", ownerEpoch: 2,
    msg: { epoch: 2, snapSeq: 3, snapshot: { snapSeq: 3, mp: { revision: 2 } } },
    existing: { epoch: 2, snapSeq: 3, snapshot: { snapSeq: 3, mp: { revision: 2 } } } }),
    { ok: true, duplicate: true }, "exact retry re-ACKs after a lost ACK");
  assert.equal(parseClientMessage(snapMsg(1, 4, { snapSeq: 3 })).error,
    "bad_snapshot", "inner and outer snapSeq must agree");
});

test("explicit owner leave elects controller, snapshot only to successor", async () => {
  const { room, store, sockets } = fakeRoom();
  const ownerToken = await claim(room);
  const owner = await join(room, { name: "Farouk", token: ownerToken, device: "dev-owner" });
  const guest = await join(room, { name: "Ahmed", device: "dev-guest" });
  const viewer = await join(room, { name: "Sara", device: "dev-viewer" });
  assert.equal(owner.me.data.role, "OWNER");
  const snap = tableSnap(owner.id, guest.id, viewer.id);
  await room.webSocketMessage(owner.ws, snapMsg(1, 1, snap));
  assert.equal(store.get("snapshot").snapshot.mp.revision, 7);
  assert.deepEqual(owner.ws.sent.at(-1),
    { cmd: "SNAPSHOT_ACK", epoch: 1, snapSeq: 1 });
  /* Exact retry after a lost ACK is confirmed again. Guest
     forgery and same-sequence different content die. */
  await room.webSocketMessage(owner.ws, snapMsg(1, 1, snap));
  assert.equal(owner.ws.sent.at(-1).duplicate, true);
  await room.webSocketMessage(guest.ws, snapMsg(1, 2, { ...snap, snapSeq: 2 }));
  assert.equal(guest.ws.sent.at(-1).cmd, "SNAPSHOT_REJECTED");
  assert.equal(guest.ws.sent.at(-1).error, "owner_only");
  const changedSnap = structuredClone(snap); changedSnap.mp.revision = 99;
  await room.webSocketMessage(owner.ws, snapMsg(1, 1, changedSnap));
  assert.equal(owner.ws.sent.at(-1).cmd, "SNAPSHOT_REJECTED");
  assert.equal(owner.ws.sent.at(-1).error, "stale_snapshot");
  assert.equal(owner.ws.sent.at(-1).storedSnapSeq, 1);
  assert.equal(store.get("snapshot").snapshot.mp.revision, 7);
  /* Snapshot never rides the participant list. */
  assert.ok(!JSON.stringify(viewer.ws.sent).includes("boneyard"));

  sockets.splice(sockets.indexOf(owner.ws), 1);
  await room.webSocketMessage(owner.ws, JSON.stringify({ cmd: "LEAVE" }));
  const elected = guest.ws.sent.find(m => m.cmd === "OWNER_ELECTED");
  assert.ok(elected, "controller elected");
  assert.equal(elected.ownerEpoch, 2);
  assert.equal(elected.snapshot.mp.hands[0][0][0], 6);
  const changed = viewer.ws.sent.find(m => m.cmd === "OWNER_CHANGED");
  assert.ok(changed && !("snapshot" in changed), "viewer gets no snapshot");
  assert.equal(store.get("meta").ownerId, guest.id);

  /* Old owner returns as guest, no snapshot, cannot broadcast. */
  const back = await join(room, { name: "Farouk", token: owner.token, device: "dev-owner" });
  assert.equal(back.id, owner.id);
  assert.equal(back.me.data.role, "GUEST");
  assert.equal(back.me.snapshot, null);
  const before = viewer.ws.sent.length;
  await room.webSocketMessage(back.ws, JSON.stringify({ cmd: "MESSAGE", to: viewer.id,
    data: { type: "STATE", ownerEpoch: 1, state: { hand: null } } }));
  assert.equal(viewer.ws.sent.length, before);
  assert.equal(back.ws.sent.at(-1).error, "owner_only");

  /* Intents route to the successor; successor HAND stays private. */
  await room.webSocketMessage(viewer.ws, JSON.stringify({ cmd: "MESSAGE", to: owner.id,
    data: { type: "INTENT", ownerId: guest.id, ownerEpoch: 2, action: "hello" } }));
  assert.equal(guest.ws.sent.at(-1).cmd, "MESSAGE");
  await room.webSocketMessage(guest.ws, JSON.stringify({ cmd: "MESSAGE", to: back.id,
    data: { type: "HAND", ownerEpoch: 2, recipientId: back.id, hand: [[6, 6]] } }));
  assert.equal(back.ws.sent.at(-1).data.hand[0][0], 6);
  assert.ok(!viewer.ws.sent.some(m => m.data?.type === "HAND"));
});

test("owner refresh within grace reclaims same seat, epoch fenced", async () => {
  const { room, store, sockets } = fakeRoom();
  const ownerToken = await claim(room);
  const owner = await join(room, { name: "Farouk", token: ownerToken });
  const guest = await join(room, { name: "Ahmed" });
  await room.webSocketMessage(owner.ws, snapMsg(1, 1, tableSnap(owner.id, guest.id, "v")));
  sockets.splice(sockets.indexOf(owner.ws), 1);
  await room.webSocketClose(owner.ws);
  await sleep(10);
  const meta = store.get("meta");
  assert.ok(meta.ownerAbsentSince, "grace started");
  assert.ok(meta.electionAt - meta.ownerAbsentSince >= OWNER_GRACE_MS - 50);
  assert.equal(meta.ownerId, owner.id, "no election during grace");
  const back = await join(room, { name: "Farouk", token: owner.token });
  assert.equal(back.id, owner.id);
  assert.equal(back.me.data.role, "OWNER");
  assert.equal(back.me.ownerReclaim, true);
  assert.equal(back.me.ownerEpoch, 2);
  assert.equal(back.me.snapshot.mp.revision, 7, "snapshot restored to owner only");
  assert.ok(guest.ws.sent.some(m => m.cmd === "OWNER_CHANGED" && m.ownerEpoch === 2));
  assert.equal(store.get("meta").ownerAbsentSince, null);
});

test("grace expiry alarm elects seated player by join order", async () => {
  const { room, store, sockets } = fakeRoom();
  const ownerToken = await claim(room);
  const owner = await join(room, { name: "Farouk", token: ownerToken });
  const viewer = await join(room, { name: "Sara" });
  const first = await join(room, { name: "Ahmed" });
  const second = await join(room, { name: "Ali" });
  const snap = { snapSeq: 1, controllerId: viewer.id, seatedIds: [owner.id, first.id, second.id],
    playerIds: [first.id, second.id], mp: { revision: 3 } };
  await room.webSocketMessage(owner.ws, snapMsg(1, 1, snap));
  sockets.splice(sockets.indexOf(owner.ws), 1);
  await room.webSocketClose(owner.ws);
  await sleep(10);
  store.get("meta").electionAt = Date.now() - 1;
  await room.alarm();
  assert.equal(store.get("meta").ownerId, first.id, "viewer skipped, earliest seated wins");
  assert.ok(first.ws.sent.some(m => m.cmd === "OWNER_ELECTED"));
  assert.ok(!viewer.ws.sent.some(m => m.cmd === "OWNER_ELECTED"));
});

test("same browser duplicates marked, reconnect token keeps identity", async () => {
  const { room } = fakeRoom();
  const ownerToken = await claim(room);
  await join(room, { name: "Farouk", token: ownerToken, device: "browser-a" });
  const one = await join(room, { name: "Mo", device: "browser-b" });
  const two = await join(room, { name: "Mo2", device: "browser-b" });
  const three = await join(room, { name: "Ali", device: "browser-c" });
  const list = three.ws.sent.filter(m => m.cmd === "PARTICIPANT_LIST").at(-1).participants;
  const byId = Object.fromEntries(list.map(p => [p.id, p]));
  assert.ok(byId[one.id].deviceGroup);
  assert.equal(byId[one.id].deviceGroup, byId[two.id].deviceGroup);
  assert.equal(byId[three.id].deviceGroup, null);
  const again = await join(room, { name: "Mo", token: one.token, device: "browser-b" });
  assert.equal(again.id, one.id, "refresh returns to same identity and seat");
});

test("snapshot deleted at room expiry", async () => {
  const { room, store } = fakeRoom();
  const ownerToken = await claim(room);
  const owner = await join(room, { name: "Farouk", token: ownerToken });
  await room.webSocketMessage(owner.ws, snapMsg(1, 1, { snapSeq: 1, seatedIds: [], playerIds: [] }));
  assert.ok(store.get("snapshot"));
  store.get("meta").expiresAt = Date.now() - 1;
  await room.alarm();
  assert.equal(store.size, 0);
});

test("concurrent election triggers elect exactly one successor", async () => {
  const { room, store, sockets } = fakeRoom(3);
  const ownerToken = await claim(room);
  const owner = await join(room, { name: "Farouk", token: ownerToken });
  const guest = await join(room, { name: "Ahmed" });
  const viewer = await join(room, { name: "Sara" });
  await room.webSocketMessage(owner.ws,
    snapMsg(1, 1, tableSnap(owner.id, guest.id, viewer.id)));
  sockets.splice(sockets.indexOf(owner.ws), 1);
  store.get("meta").ownerAbsentSince = Date.now() - 20000;
  store.get("meta").electionAt = Date.now() - 1;
  await Promise.all([
    room.alarm(), room.alarm(),
    room.webSocketMessage(owner.ws, JSON.stringify({ cmd: "LEAVE" })),
    room.webSocketClose(owner.ws), room.alarm() ]);
  const elected = [guest, viewer]
    .flatMap(x => x.ws.sent.filter(m => m.cmd === "OWNER_ELECTED"));
  assert.equal(elected.length, 1, "one winner, snapshot to one socket");
  assert.equal(elected[0].ownerEpoch, 2, "epoch increments once");
  assert.equal(store.get("meta").ownerId, guest.id);
  assert.equal(store.get("meta").ownerEpoch, 2);
});

test("snapshot writes serialize against election and each other", async () => {
  const { room, store, sockets } = fakeRoom(3);
  const ownerToken = await claim(room);
  const owner = await join(room, { name: "Farouk", token: ownerToken });
  const guest = await join(room, { name: "Ahmed" });
  const snap1 = tableSnap(owner.id, guest.id, "v");
  await room.webSocketMessage(owner.ws, snapMsg(1, 1, snap1));
  const snap2 = structuredClone(snap1); snap2.snapSeq = 2; snap2.mp.revision = 8;
  const snap3 = structuredClone(snap1); snap3.snapSeq = 3; snap3.mp.revision = 9;
  /* Reverse order: seq 3 lands first, seq 2 must be rejected. */
  await Promise.all([
    room.webSocketMessage(owner.ws, snapMsg(1, 3, snap3)),
    room.webSocketMessage(owner.ws, snapMsg(1, 2, snap2)) ]);
  assert.equal(store.get("snapshot").snapSeq, 3);
  assert.ok(owner.ws.sent.some(m => m.cmd === "SNAPSHOT_ACK" && m.snapSeq === 3));
  assert.ok(owner.ws.sent.some(m => m.cmd === "SNAPSHOT_REJECTED" &&
    m.error === "stale_snapshot" && m.storedSnapSeq === 3));
  /* A snapshot queued before explicit leave is the one elected
     with; a later old-owner snapshot cannot overwrite escrow. */
  const snap4 = structuredClone(snap1); snap4.snapSeq = 4; snap4.mp.revision = 10;
  sockets.splice(sockets.indexOf(owner.ws), 1);
  await Promise.all([
    room.webSocketMessage(owner.ws, snapMsg(1, 4, snap4)),
    room.webSocketMessage(owner.ws, JSON.stringify({ cmd: "LEAVE" })) ]);
  const elected = guest.ws.sent.find(m => m.cmd === "OWNER_ELECTED");
  assert.equal(elected.snapshot.mp.revision, 10);
  const snap5 = structuredClone(snap1); snap5.snapSeq = 5; snap5.mp.revision = 11;
  await room.webSocketMessage(owner.ws, snapMsg(1, 5, snap5));
  assert.equal(owner.ws.sent.at(-1).cmd, "SNAPSHOT_REJECTED");
  assert.equal(store.get("snapshot").snapSeq, 4);
});

test("client carries takeover, timers, device marker, v3.3.9 menu", () => {
  const client = readFileSync(new URL("../public/index.html", import.meta.url), "utf8");
  for (const needle of ["OWNER_ELECTED", "OWNER_CHANGED", "roomsRestore",
    "dominoRoomSnapshot:", "graceDeadlines", "redealDeadline", "Same device",
    "نفس الجهاز", "team-player", "Tap one player, then another",
    "cmd:\"LEAVE\"", "classicDominoDevice", "roomsEpoch",
    "roomsSnapshotAck", "roomsSnapshotRejected", "roomSnapPending",
    "roomSnapRetryTimer", "SNAPSHOT_REJECTED", "storedSnapSeq"])
    assert.ok(client.includes(needle), needle);
  assert.ok(client.includes("Rooms v3.4.2"));
});

test("live failure regressions: epoch, overlay, fallback, ping, snapshot size", async () => {
  const client = readFileSync(new URL("../public/index.html", import.meta.url), "utf8");
  assert.ok(client.includes("F4T.roomsEpoch=roomEpoch"), "server epoch captured");
  assert.ok(client.includes("Per-message rejections"), "ERROR does not reopen overlay");
  assert.ok(client.includes('cmd:"PING"'), "guest ping drives due election");
  assert.ok(client.includes("classicDominoDevice="), "device cookie fallback");
  assert.equal(electSuccessor({ connectedIds: ["old", "guest"], joinSeq: { guest: 2 },
    oldOwnerId: "old", snapshot: { controllerId: "old", seatedIds: ["old"],
      playerIds: ["old"], viewerIds: [] } }), "guest",
    "unconfirmed guest after stale snapshot still elected");
  assert.equal(electSuccessor({ connectedIds: ["old", "viewer"], joinSeq: { viewer: 2 },
    oldOwnerId: "old", snapshot: { seatedIds: ["old"], playerIds: ["old"],
      viewerIds: ["viewer"] } }), null, "explicit viewer still excluded");
  const big = { snapSeq: 1, seatedIds: [], playerIds: [], pad: "x".repeat(100000) };
  assert.equal(parseClientMessage(snapMsg(1, 1, big)).ok, true,
    "snapshot above message cap accepted");
  assert.equal(parseClientMessage(JSON.stringify({ cmd: "MESSAGE", to: "x",
    data: { type: "STATE", pad: "x".repeat(100000) } })).error, "message_size");
  const { room, store, sockets } = fakeRoom();
  const ownerToken = await claim(room);
  const owner = await join(room, { name: "Farouk", token: ownerToken });
  const guest = await join(room, { name: "Ahmed" });
  await room.webSocketMessage(owner.ws, snapMsg(1, 1,
    { snapSeq: 1, controllerId: owner.id, seatedIds: [owner.id],
      playerIds: [owner.id], choices: { [owner.id]: "player" } }));
  sockets.splice(sockets.indexOf(owner.ws), 1);
  await room.webSocketClose(owner.ws);
  store.get("meta").electionAt = Date.now() - 1;
  await room.webSocketMessage(guest.ws, JSON.stringify({ cmd: "PING" }));
  assert.equal(store.get("meta").ownerId, guest.id, "ping completes due takeover");
  assert.ok(guest.ws.sent.some(m => m.cmd === "OWNER_ELECTED"));
});

test("Review notes: room_full fatal, oversize snapshot rejected", async () => {
  const client = readFileSync(new URL("../public/index.html", import.meta.url), "utf8");
  assert.ok(client.includes('"room_full"]'), "room_full is fatal entry error");
  assert.ok(client.includes("This room is full."), "room_full has clear message");
  assert.ok(client.includes("snapshot_too_large: keep roomSnapSig"),
    "oversize rejection stops pending retry without resend loop");
  const huge = { snapSeq: 9, seatedIds: [], playerIds: [], pad: "x".repeat(300000) };
  const parsed = parseClientMessage(snapMsg(1, 9, huge));
  assert.equal(parsed.ok, false);
  assert.equal(parsed.error, "snapshot_too_large");
  assert.equal(parsed.cmd, "SNAPSHOT");
  assert.equal(parsed.epoch, 1);
  assert.equal(parsed.snapSeq, 9);
  const { room, store } = fakeRoom();
  const ownerToken = await claim(room);
  const owner = await join(room, { name: "Farouk", token: ownerToken });
  await room.webSocketMessage(owner.ws, snapMsg(1, 9, huge));
  assert.equal(owner.ws.sent.at(-1).cmd, "SNAPSHOT_REJECTED");
  assert.equal(owner.ws.sent.at(-1).error, "snapshot_too_large");
  assert.equal(owner.ws.sent.at(-1).snapSeq, 9);
  assert.equal(store.get("snapshot"), undefined, "oversize snapshot not stored");
});

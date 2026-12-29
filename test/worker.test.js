import test from "node:test";
import assert from "node:assert/strict";
import { DominoRoom } from "../src/worker.js";
function fakeRoom() {
  const store = new Map(), sockets = [];
  const ctx = { storage: {
      get: async k => store.get(k), put: async (k, v) => store.set(k, v),
      setAlarm: async () => {}, delete: async k => store.delete(k), deleteAll: async () => store.clear() },
    getWebSockets: () => sockets };
  return { room: new DominoRoom(ctx, {}), store, sockets };
}
function fakeSocket(attachment) {
  return { attachment, sent: [], deserializeAttachment() { return this.attachment; },
    serializeAttachment(v) { this.attachment = v; },
    send(raw) { this.sent.push(JSON.parse(raw)); }, close() {} };
}
test("room code claim is exclusive", async () => {
  const { room } = fakeRoom();
  const req = () => new Request("https://room.internal/internal/claim", { method: "POST",
    headers: { "content-type": "application/json" }, body: JSON.stringify({ code: "123456" }) });
  const first = await room.fetch(req()); assert.equal(first.status, 200);
  const body = await first.json(); assert.match(body.ownerToken, /^[a-f0-9]{64}$/);
  assert.equal((await room.fetch(req())).status, 409);
});
test("broker routes intent to owner and hand only to its player", async () => {
  const { room, store, sockets } = fakeRoom();
  store.set("meta", { code: "123456", ownerId: "owner", ownerEpoch: 1, expiresAt: Date.now() + 60000,
    identities: {} });
  const owner = fakeSocket({ id: "owner", name: "Farouk", role: "OWNER", windowStart: Date.now(), count: 0 });
  const guest = fakeSocket({ id: "guest", name: "Ahmed", role: "GUEST", windowStart: Date.now(), count: 0 });
  const viewer = fakeSocket({ id: "viewer", name: "Sara", role: "GUEST", windowStart: Date.now(), count: 0 });
  sockets.push(owner, guest, viewer);
  await room.webSocketMessage(guest, JSON.stringify({ cmd: "MESSAGE", to: "owner|viewer",
    data: { type: "INTENT", action: "play", tile: "6-6" } }));
  assert.equal(owner.sent.length, 1); assert.equal(viewer.sent.length, 0);
  await room.webSocketMessage(owner, JSON.stringify({ cmd: "MESSAGE", to: "guest",
    data: { type: "HAND", ownerEpoch: 1, recipientId: "guest", hand: [[6, 6]] } }));
  assert.equal(guest.sent.at(-1).data.hand[0][0], 6); assert.equal(viewer.sent.length, 0);
  await room.webSocketMessage(guest, JSON.stringify({ cmd: "MESSAGE", to: "viewer",
    data: { type: "STATE", ownerEpoch: 1, state: { hand: null } } }));
  assert.equal(viewer.sent.length, 0);
  assert.equal(guest.sent.at(-1).error, "owner_only");
});
test("v3.3 claim validates code and health reports version", async () => {
  const { room } = fakeRoom();
  const bad = await room.fetch(new Request("https://room.internal/internal/claim",
    { method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({ code: "abc" }) }));
  assert.equal(bad.status, 400);
  const worker = (await import("../src/worker.js")).default;
  const health = await worker.fetch(new Request("https://x/api/health"), {});
  assert.equal((await health.json()).version, "3.4.2");
});

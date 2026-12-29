import test from "node:test";
import assert from "node:assert/strict";
import { cleanDisplayName, makeRoomCode, parseClientMessage, routeDecision } from "../src/room-core.js";
const owner = { id: "owner" }, guest = { id: "guest" }, viewer = { id: "viewer" };
test("names and codes are bounded", () => {
  assert.equal(cleanDisplayName(" <Farouk>  Ahmed "), "Farouk Ahmed");
  assert.equal(makeRoomCode(() => 0), "000000");
  assert.equal(makeRoomCode(() => 0.9999999), "999999");
});
test("guest intent reaches owner only even if addressed to everyone", () => {
  const d = routeDecision({ sender: guest, recipients: ["owner", "viewer"],
    data: { type: "INTENT", action: "play", tile: "6-6" }, ownerId: "owner" });
  assert.deepEqual(d, { ok: true, recipients: ["owner"] });
});
test("private hand is single-recipient and recipient-bound", () => {
  assert.equal(routeDecision({ sender: owner, recipients: ["guest", "viewer"],
    data: { type: "HAND", recipientId: "guest" }, ownerId: "owner" }).ok, false);
  assert.equal(routeDecision({ sender: owner, recipients: ["guest"],
    data: { type: "HAND", recipientId: "viewer" }, ownerId: "owner" }).ok, false);
  assert.equal(routeDecision({ sender: owner, recipients: ["guest"],
    data: { type: "HAND", recipientId: "guest" }, ownerId: "owner" }).ok, true);
});
test("public state cannot carry a hand and guests cannot forge state", () => {
  assert.equal(routeDecision({ sender: owner, recipients: ["guest"],
    data: { type: "STATE", state: { hand: [[6, 6]] } }, ownerId: "owner" }).ok, false);
  assert.equal(routeDecision({ sender: guest, recipients: ["viewer"],
    data: { type: "STATE", state: { hand: null } }, ownerId: "owner" }).ok, false);
});
test("malformed and oversized messages are rejected", () => {
  assert.equal(parseClientMessage("nope").ok, false);
  assert.equal(parseClientMessage("x".repeat(70000)).ok, false);
  assert.equal(parseClientMessage(JSON.stringify({ cmd: "PING" })).ok, true);
});
test("v3.3 nested private hand in public state is rejected, reveal allowed", async () => {
  const { containsPrivateHand } = await import("../src/room-core.js");
  assert.equal(containsPrivateHand({ players: [{ hand: [[6,6]] }] }), true);
  assert.equal(containsPrivateHand({ boneyard: [[1,2]] }), true);
  assert.equal(containsPrivateHand({ hand: null, boneyardCount: 14,
    revealedHands: [[[6,6]]], chain: [[6,6]] }), false);
  assert.equal(routeDecision({ sender: owner, recipients: ["guest"],
    data: { type: "STATE", state: { hand: null, players: [{ hand: [[1,1]] }] } },
    ownerId: "owner" }).ok, false);
  assert.equal(routeDecision({ sender: owner, recipients: ["guest"],
    data: { type: "STATE", state: { hand: null, revealedHands: [[[1,1]]] } },
    ownerId: "owner" }).ok, true);
});
test("v3.3 emoji names are not split", () => {
  assert.equal(Array.from(cleanDisplayName("😀".repeat(25))).length, 20);
});

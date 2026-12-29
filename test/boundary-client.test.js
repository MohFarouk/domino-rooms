import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { routeDecision } from "../src/room-core.js";

/* Boundary rebuild guard: the Rooms client must be generated from the
   current Free4Talk build (leaver grace + openSeat round boundary),
   with Rooms lobby/transport/name-entry patches. npm test rebuilds first. */
const client = readFileSync(new URL("../public/index.html", import.meta.url), "utf8");
const source = readFileSync(new URL("../../free4talk/index.html", import.meta.url), "utf8");
const sourceHash = createHash("sha256").update(source).digest("hex");

test("boundary: client generated from current Free4Talk source", () => {
  assert.ok(client.includes(`sha256:${sourceHash}`),
    "generated-from hash must equal current free4talk/index.html");
});

test("boundary: 60s leaver grace and pending seat survive transport patching", () => {
  assert.ok(client.includes("},60000);"), "60 second grace timer");
  assert.ok(client.includes("openSeat:boundary,pendingOpenSeat:!boundary"),
    "mid-round expiry stays pending, not joinable");
  assert.ok(client.includes("pendingOpenSeat:!!p.pendingOpenSeat"),
    "projection carries the pending flag, no hand data");
  assert.ok(client.includes("if(!v||!target||!target.openSeat||st.promotion) return false;"),
    "promotion joinability is openSeat only, never vacant");
  assert.ok(!client.includes("vacant||target.openSeat"));
  assert.ok(!client.includes("p.vacant||p.openSeat"));
});

test("boundary: Rooms transport patches still applied exactly once", () => {
  for (const marker of ["function roomsPost(msg){",
    "const F4T_ORIGIN=location.origin;",
    "function f4tPost(msg){ roomsPost(msg); }",
    'transport:"rooms",roomCode:standaloneRoomCode'])
    assert.equal(client.split(marker).length - 1, 1, marker);
  assert.ok(!client.includes("https://www.free4talk.com"),
    "no Free4Talk origin left in Rooms client");
});

test("boundary: broker allows pending-seat state, still blocks hands", () => {
  const owner = { id: "owner" };
  const pendingState = { hand: null, phase: "playing",
    players: [{ name: "AI", ai: true, openSeat: false,
      pendingOpenSeat: true, boundaryOpenSeat: false }] };
  assert.equal(routeDecision({ sender: owner, recipients: ["guest"],
    data: { type: "STATE", state: pendingState }, ownerId: "owner" }).ok, true);
  const smuggled = structuredClone(pendingState);
  smuggled.players[0].hand = [[6, 6]];
  assert.equal(routeDecision({ sender: owner, recipients: ["guest"],
    data: { type: "STATE", state: smuggled }, ownerId: "owner" }).ok, false);
});

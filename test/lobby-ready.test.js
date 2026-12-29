import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const client = readFileSync(new URL("../public/index.html", import.meta.url), "utf8");

test("READY: boot READY queues exactly once before socket, flushes first", () => {
  const m = client.match(/function roomsPost\(msg\)\{[\s\S]*?\n\}/);
  assert.ok(m, "roomsPost present");
  let roomSocket = null;
  const roomQueue = [];
  const roomsPost = eval(`(function(roomSocketRef, roomQueue){
    let roomSocket = roomSocketRef;
    ${m[0]}
    return { roomsPost, setSocket: (s) => { roomSocket = s; } };
  })`)(roomSocket, roomQueue);
  // Boot: f4tSendReady runs before any lobby socket exists.
  roomsPost.roomsPost({ cmd: "READY" });
  roomsPost.roomsPost({ cmd: "READY" }); // manual Retry tap pre-connect
  roomsPost.roomsPost({ cmd: "MESSAGE", data: { type: "intent" } });
  assert.deepEqual(roomQueue.map((x) => x.cmd), ["READY", "MESSAGE"],
    "READY queued once, ahead of intents, never dropped");
  const sent = [];
  roomsPost.setSocket({ readyState: 1, send: (s) => sent.push(JSON.parse(s)) });
  roomsPost.roomsPost({ cmd: "READY" });
  assert.deepEqual(sent, [{ cmd: "READY" }], "open socket sends immediately");
  assert.ok(client.includes("const q=roomQueue; roomQueue=[];") &&
    client.includes("q.forEach(m=>ws.send(JSON.stringify(m)));"),
    "onopen flushes the queue");
});

test("lobbyBtn: visible in lobby only, own phone grid row, wired", () => {
  assert.ok(client.includes("body.f4t-lobby #lobbyBtn{display:inline-flex;"),
    "button shown in lobby (shared CSS hides it for Free4Talk)");
  assert.ok(client.includes('grid-template-areas:"modes modes" "difficulty difficulty" "lobby nameRoom" "host host"'),
    "controller phone lobby compact: counts share row with Name & room");
  assert.ok(client.includes('grid-template-areas:"lobby nameRoom";row-gap:0'),
    "non-controller phone lobby keeps counts plus button in one row");
  assert.ok(client.includes("body.f4t-lobby #lobbyBtn{grid-area:nameRoom;width:100%"));
  assert.equal(client.split('id="lobbyBtn"').length - 1, 1, "exactly one button");
  assert.ok(client.includes("if(btn) btn.onclick=()=>openLobby();"), "click reopens lobby");
});

test("lobby clip: card caps height and scrolls inside short stages", () => {
  assert.ok(client.includes(".lobby-card{max-height:calc(100dvh - 32px);overflow-y:auto;"));
  assert.ok(client.includes(".lobby-overlay{overflow-y:auto;overscroll-behavior:contain;box-sizing:border-box}"));
  assert.ok(client.includes(".lobby-card input{box-sizing:border-box}"));
  assert.ok(client.includes("@media (max-height:420px) and (max-width:900px){\n    body.f4t-active.f4t-lobby .mode-bar{flex-wrap:wrap;overflow:visible}"),
    "short landscape lobby bar wraps instead of clipping the button");
});

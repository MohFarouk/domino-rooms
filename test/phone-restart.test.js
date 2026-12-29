import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const client = readFileSync(new URL("../public/index.html", import.meta.url), "utf8");
const source = readFileSync(new URL("../../free4talk/index.html", import.meta.url), "utf8");

test("phone lobby: no fifth auto-placed row, counts share row with Name & room", () => {
  assert.ok(client.includes(
    'grid-template-areas:"modes modes" "difficulty difficulty" "lobby nameRoom" "host host"'),
    "portrait lobby is four compact rows");
  assert.ok(client.includes("body.f4t-lobby #lobbyBtn{grid-area:nameRoom"),
    "Name & room has a named grid area, never auto-placed");
  assert.ok(client.includes("grid-template-columns:repeat(4,minmax(0,1fr))"),
    "modes one row of four on phone");
  assert.ok(!client.includes('"modes" "difficulty" "lobby" "room" "host"'),
    "old five-row Rooms grid gone");
  const late = client.indexOf("Late Rooms phone header/lobby");
  const shared = client.indexOf("Phone lobby + player pyramid");
  assert.ok(late > shared, "Rooms phone CSS is late and wins the cascade");
  assert.ok(client.includes("@media (max-height:420px) and (max-width:900px)"),
    "short landscape phones covered, PC 1187x460 matches nothing");
  assert.ok(!source.includes("Late Rooms phone header/lobby"),
    "Free4Talk source untouched");
});

test("restart match: host confirm seats waiting player in a fresh match", () => {
  assert.equal(client.split('id="hostRestartBtn"').length - 1, 1,
    "exactly one restart button, in host controls");
  assert.ok(client.includes("إعادة الماتش وتنزيل المستني") &&
    client.includes("Restart & seat waiting player"), "bilingual label");
  assert.ok(client.includes('if(typeof G!=="undefined"&&G) return {mode:"2p",waiting};'),
    "vs computer plus waiting friend restarts as two players");
  assert.ok(client.includes("MP.players.some(p=>p.ai||p.openSeat)"),
    "multiplayer restart only when a computer/open seat exists");
  assert.ok(client.includes("مش هيكمل إيد الكمبيوتر") &&
    client.includes("will not continue the computer hand"),
    "confirm says fresh match, no inherited computer hand");
  assert.ok(client.includes('f4tOwnerStart(target.mode,{aiFill:true})'),
    "owner reuses proven start/seating path with confirmed aiFill");
  assert.ok(client.includes('f4tIntent("hostStart",'),
    "guest controller sends hostStart intent");
  assert.ok(client.includes("e.stopImmediatePropagation()"),
    "shared mode-confirm handler cannot also fire");
  assert.ok(client.includes("f4tIsController()&&\n    !!roomsRestartTarget()") ||
    client.includes("!!roomsRestartTarget()"),
    "button only for controller with a waiting player and computer seat");
  assert.ok(!source.includes("hostRestartBtn"),
    "Free4Talk source untouched");
});

import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const client = readFileSync(new URL("../public/index.html", import.meta.url), "utf8");
const source = readFileSync(new URL("../../free4talk/index.html", import.meta.url), "utf8");

test("end-card names: themed text, no dark profile plate in Rooms", () => {
  assert.ok(client.includes("body .end-card .f4t-name{background:transparent;"),
    "score names lose the dark plate (was dark text on dark, contrast 1.01)");
  assert.ok(client.includes("body .end-card h2 .f4t-name{color:#e6c98a;"),
    "title winner name is gold like the draw button");
  assert.ok(client.includes("font:inherit;width:auto;height:auto;"),
    "name inherits Amiri/Georgia and is not clipped by the 19px plate box");
  assert.ok(client.includes("text-overflow:ellipsis"),
    "long names ellipsize inside the old width caps");
  assert.ok(!source.includes("body .end-card .f4t-name{background:transparent;"),
    "Free4Talk source untouched by the Rooms fix");
});

test("room panel: visible button, code/link, copy/share, leave/new", () => {
  assert.equal(client.split('id="roomBtn"').length - 1, 1, "exactly one room button");
  assert.equal(client.split('id="roomOverlay"').length - 1, 1, "exactly one panel");
  assert.ok(client.includes("body.room-connected #roomBtn{display:inline-block}"),
    "button appears once connected, lobby and mid-game");
  assert.ok(client.includes('b.textContent=code?(ar?"الروم ":"Room ")+code'),
    "button shows the current room code");
  for (const id of ["roomShareBtn","roomCopyLinkBtn","roomCopyCodeBtn",
                    "roomSharePlainBtn","roomNewBtn","roomLeaveBtn","roomCloseBtn","roomCodeBig","roomLink"])
    assert.ok(client.includes(`id="${id}"`), id + " present");
  assert.ok(client.includes("navigator.share({title:"), "native share first");
  assert.ok(client.includes("navigator.clipboard.writeText(text)"), "copy fallback");
  assert.ok(client.includes("roomShareUrl(standaloneRoomCode)"),
    "share/copy use the current room link, never a stale code");
  assert.ok(client.includes("مشاركة لينك بالكود") &&
    client.includes("مشاركة من غير كود") &&
    client.includes("نسخ الكود لوحده"),
    "both share options: prefilled-code link, and plain link + code separately");
  assert.ok(client.includes("codeEl.value=standaloneRoomCode"),
    "prefilled link fills the code field, still editable in the lobby");
});

test("exit/new-room: soft reset, no reload, mid-game asks once", () => {
  assert.ok(client.includes('try{ ws.close(1000,"leave"); }'),
    "leave closes the socket so server leaver rules apply");
  assert.ok(client.includes("roomConnectSeq++; clearTimeout(roomReconnectTimer);"),
    "leave cancels pending connect/reconnect, no ping-pong back");
  assert.ok(client.includes('history.replaceState(null,"",location.pathname)'),
    "room code leaves the URL without editing the link by hand");
  assert.ok(client.includes("MP=null; G=null; chainSeq=[]; hand=[];"),
    "table resets to the boot waiting state");
  assert.ok(client.includes("exitRoom(); openLobby();"),
    "leave reopens the lobby in the same page");
  assert.ok(client.includes('exitRoom(); connectRoom(nm,"","");'),
    "new room connects straight from the panel");
  assert.ok(client.includes('btn.dataset.armed!=="1"'),
    "mid-game leave/new-room needs a confirming second tap");
  assert.ok(!client.includes("location.reload"), "no reload path");
});

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const html = readFileSync(new URL("../public/index.html", import.meta.url), "utf8");

test("language toggle resyncs Rooms-only labels", () => {
  assert.match(html, /function syncLanguageUi\(\)/);
  assert.match(html, /btn\.textContent=ar\?"الاسم والروم":"Name & room"/);
  assert.match(html, /cat\.textContent=ar\?"؟":"\?"/);
  assert.match(html, /diff\.setAttribute\("aria-label",ar\?"مستوى الكمبيوتر":"Computer level"\)/);
  assert.match(html, /setTimeout\(\(\)=>syncLanguageUi\(\),0\)/);
  // Lobby footer keeps the room code after a toggle render.
  assert.match(html, /standaloneRoomCode\?" · "\+L10n\(\)\.room\+" "\+standaloneRoomCode:""/);
});

test("11 toggle cycles keep every label in the active language", () => {
  const els = {};
  const mk = () => ({ textContent: "", attrs: {},
    setAttribute(k, v) { this.attrs[k] = v; } });
  ["lobbyBtn", "catalogBtn", "difficulty", "roomBtn"].forEach(id => els[id] = mk());
  let lang = "ar", standaloneRoomCode = "399818";
  const document = { getElementById: id => els[id] || null,
    body: { classList: { toggle() {} } } };
  const syncRoomUi = () => { els.roomBtn.textContent =
    (lang === "ar" ? "الروم " : "Room ") + standaloneRoomCode; };
  const roomPanelText = () => {};
  const src = html.match(/function syncLanguageUi\(\)\{[\s\S]*?\n\}/)[0];
  const syncLanguageUi = eval(`(function(){ ${src}; return syncLanguageUi; })()`);
  for (let i = 0; i < 11; i++) {
    lang = lang === "ar" ? "en" : "ar"; syncLanguageUi();
    const ar = lang === "ar";
    assert.equal(els.lobbyBtn.textContent, ar ? "الاسم والروم" : "Name & room");
    assert.equal(els.catalogBtn.textContent, ar ? "؟" : "?");
    assert.equal(els.difficulty.attrs["aria-label"],
      ar ? "مستوى الكمبيوتر" : "Computer level");
    assert.equal(els.roomBtn.textContent, (ar ? "الروم " : "Room ") + "399818");
  }
});

test("first load with saved English syncs catalog glyph and difficulty aria", () => {
  // initLobby must call syncLanguageUi (not only syncRoomUi) so a
  // first load with classicDominoLang=en does not keep Arabic
  // catalog glyph / difficulty aria-label until first toggle.
  assert.match(html, /setTimeout\(\(\)=>syncLanguageUi\(\),0\); \}\);\n  syncLanguageUi\(\);\n  document\.getElementById\("lobbyStart"\)/);
  const els = {};
  const mk = (t = "") => ({ textContent: t, attrs: {},
    setAttribute(k, v) { this.attrs[k] = v; } });
  els.lobbyBtn = mk("الاسم والروم"); els.catalogBtn = mk("؟");
  els.difficulty = mk(); els.difficulty.attrs["aria-label"] = "مستوى الكمبيوتر";
  els.roomBtn = mk();
  let lang = "en", standaloneRoomCode = "";
  const document = { getElementById: id => els[id] || null,
    body: { classList: { toggle() {} } } };
  const syncRoomUi = () => {};
  const roomPanelText = () => {};
  const src = html.match(/function syncLanguageUi\(\)\{[\s\S]*?\n\}/)[0];
  const syncLanguageUi = eval(`(function(){ ${src}; return syncLanguageUi; })()`);
  syncLanguageUi();
  assert.equal(els.catalogBtn.textContent, "?");
  assert.equal(els.difficulty.attrs["aria-label"], "Computer level");
  assert.equal(els.lobbyBtn.textContent, "Name & room");
});

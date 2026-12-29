import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const client = readFileSync(new URL("../public/index.html", import.meta.url), "utf8");

test("profile fallback: unknown opponent never wears my name, avatar initial", () => {
  const m = client.match(/function f4tProfileFrame\(id,type,cls\)\{[\s\S]*?\n\}/);
  assert.ok(m, "profile frame present");
  const make = (roomNames, meId, lang) => eval(`(function(){
    const document={createElement:()=>({className:"",textContent:""})};
    const F4T={me:meId?{id:meId}:null};
    const playerName=()=>"Farouk";
    const roomNames=${JSON.stringify(roomNames)}, lang=${JSON.stringify(lang)};
    ${m[0]}
    return f4tProfileFrame;
  })()`);
  // Known name wins; own plate may fall back to entered name pre-list.
  assert.equal(make({ a: "Ahmed" }, "me", "ar")("a", "name", "x").textContent, "Ahmed");
  assert.equal(make({}, "me", "ar")("me", "name", "x").textContent, "Farouk");
  // Unknown opponent: neutral, never my name, both languages.
  assert.equal(make({}, "me", "ar")("other", "name", "x").textContent, "لاعب");
  assert.equal(make({}, "me", "en")("other", "name", "x").textContent, "Player");
  assert.equal(make({}, null, "ar")("other", "name", "x").textContent, "لاعب");
  // Avatar: initial of known/own name, placeholder otherwise, emoji intact.
  assert.equal(make({ a: "Ahmed" }, "me", "en")("a", "avatar", "x").textContent, "A");
  assert.equal(make({ a: "😀Sara" }, "me", "en")("a", "avatar", "x").textContent, "😀");
  assert.equal(make({}, "me", "ar")("other", "avatar", "x").textContent, "؟");
});

test("health: network failure retries, only proto mismatch blocks", async () => {
  assert.ok(client.includes('fetch("/api/health",{signal:ctl.signal,cache:"no-store"})'),
    "health fetch is no-store with a timeout signal");
  assert.ok(client.includes("setTimeout(()=>ctl.abort(),5000)"), "health cannot hang connect");
  assert.ok(client.includes("if(health&&health.proto!==ROOMS_PROTO)"),
    "only a reachable mismatched server blocks");
  assert.ok(client.includes("if(!health){") &&
    client.includes("roomReconnectTimer=setTimeout(()=>connectRoom(name,code,ownerToken||\"\")"),
    "unreachable health schedules a reconnect instead of dying");
  const worker = (await import("../src/worker.js")).default;
  const health = await worker.fetch(new Request("https://x/api/health"), {});
  assert.equal(health.status, 200);
  assert.equal(health.headers.get("cache-control"), "no-store");
  const body = await health.json();
  assert.deepEqual([body.ok, body.proto], [true, 2]);
});

test("READY: resent exactly once on every socket open, queue first", () => {
  assert.ok(client.includes('if(!q.some(m=>m.cmd==="READY")) q.unshift({cmd:"READY"});'),
    "reconnect announces READY when boot queue already flushed");
  assert.ok(client.includes("const q=roomQueue; roomQueue=[];"), "queue drained once");
});

test("reconnect: replaced socket stops, wrong code caps, races guarded", () => {
  assert.ok(client.includes("if(ev.code===4001)"), "4001 replaced-socket handled");
  assert.ok(client.includes("This room is open somewhere else."),
    "4001 stops instead of ping-ponging between tabs");
  assert.ok(client.includes("if(!opened&&++roomFailStreak>=8)"),
    "never-opened socket (wrong code) caps reconnects");
  assert.ok(client.includes("opened=true; roomRetryMs=1500; roomFailStreak=0;"),
    "successful open resets backoff and streak");
  assert.ok(client.includes("const seq=++roomConnectSeq; clearTimeout(roomReconnectTimer);"),
    "manual connect cancels pending reconnect");
  assert.equal(client.split("if(seq!==roomConnectSeq) return;").length - 1, 2,
    "stale async connect (create/health) cannot overwrite a newer one");
});

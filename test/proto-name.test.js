import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { ROOMS_PROTO, validProto, cleanDisplayName } from "../src/room-core.js";
import worker from "../src/worker.js";

const client = readFileSync(new URL("../public/index.html", import.meta.url), "utf8");

test("proto: only PROTO=1 accepted, health and client agree", async () => {
  assert.equal(ROOMS_PROTO, 1);
  assert.ok(validProto("1"));
  for (const bad of ["", "0", "2", "01", " 1", null, undefined])
    assert.equal(validProto(bad), false, String(bad));
  const health = await worker.fetch(new Request("https://rooms.test/api/health"), {});
  assert.equal((await health.json()).proto, 1);
  assert.ok(client.includes("const ROOMS_PROTO=1;"));
  assert.ok(client.includes('"/ws?proto="+ROOMS_PROTO+'));
  assert.ok(client.includes("health.proto!==ROOMS_PROTO"));
});

test("proto: websocket without proto is rejected before room lookup", async () => {
  const env = { ROOMS: { idFromName: () => { throw new Error("must not reach DO"); },
    get: () => { throw new Error("must not reach DO"); } } };
  for (const q of ["code=123456&name=X", "proto=2&code=123456&name=X"]) {
    const res = await worker.fetch(
      new Request("https://rooms.test/ws?" + q,
        { headers: { Upgrade: "websocket" } }), env);
    assert.equal(res.status, 426);
    assert.equal((await res.json()).error, "proto_mismatch");
  }
});

test("name: client and server clean identically, emoji never split", () => {
  const m = client.match(/const cleanName=n=>Array\.from\(.*?\.join\(""\);/);
  assert.ok(m, "patched cleanName present exactly in generated client");
  const cleanName = eval("(" + m[0].replace("const cleanName=", "").replace(/;$/, "") + ")");
  const cases = [
    "  فاروق  ", "<b>Ahmed</b>", "a".repeat(30),
    "😀".repeat(25), "Farouk\u0007\u001fTest", "O'Brien \"x\"",
    "  محمد   فاروق  ", "",
  ];
  for (const c of cases) assert.equal(cleanName(c), cleanDisplayName(c), JSON.stringify(c));
  assert.equal(Array.from(cleanName("😀".repeat(25))).length, 20);
  assert.ok(!client.includes('.trim().slice(0,20);'), "old UTF-16 slice gone");
});

import { MAX_PARTICIPANTS, ROOM_TTL_MS, cleanDisplayName, makeRoomCode,
  parseClientMessage, participantList, routeDecision, validRoomCode,
  MAX_IDENTITIES, ROOMS_VERSION, ROOMS_PROTO, validProto } from "./room-core.js";

const json = (body, status = 200) => new Response(JSON.stringify(body), {
  status, headers: { "content-type": "application/json; charset=utf-8",
    "cache-control": "no-store", "x-content-type-options": "nosniff" } });
const token = () => crypto.randomUUID().replaceAll("-", "") + crypto.randomUUID().replaceAll("-", "");
async function hash(value) {
  const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(String(value)));
  return [...new Uint8Array(bytes)].map(b => b.toString(16).padStart(2, "0")).join("");
}

export class DominoRoom {
  constructor(ctx, env) { this.ctx = ctx; this.env = env; }
  async meta() { return await this.ctx.storage.get("meta"); }
  sockets() {
    return this.ctx.getWebSockets().map(ws => ({ ws, attachment: ws.deserializeAttachment() }))
      .filter(x => x.attachment?.id);
  }
  send(ws, data) { try { ws.send(JSON.stringify(data)); } catch {} }
  broadcastList() {
    const participants = participantList(this.sockets());
    for (const { ws } of this.sockets())
      this.send(ws, { cmd: "PARTICIPANT_LIST", participants });
  }
  async fetch(request) {
    const url = new URL(request.url);
    if (url.pathname === "/internal/claim" && request.method === "POST") {
      const now = Date.now(), old = await this.meta();
      if (old && old.expiresAt > now) return json({ ok: false }, 409);
      const body = await request.json().catch(() => ({}));
      if (!validRoomCode(body.code)) return json({ ok: false }, 400);
      const ownerToken = token();
      const meta = { code: body.code, ownerId: null,
        ownerTokenHash: await hash(ownerToken), createdAt: now,
        expiresAt: now + ROOM_TTL_MS, identities: {} };
      await this.ctx.storage.put("meta", meta);
      await this.ctx.storage.setAlarm(meta.expiresAt);
      return json({ ok: true, code: body.code, ownerToken });
    }
    if (url.pathname !== "/ws") return json({ error: "not_found" }, 404);
    if (request.headers.get("Upgrade") !== "websocket")
      return json({ error: "websocket_required" }, 426);
    if (!validProto(url.searchParams.get("proto")))
      return json({ error: "proto_mismatch", proto: ROOMS_PROTO }, 426);
    const code = url.searchParams.get("code") || "";
    const name = cleanDisplayName(url.searchParams.get("name"));
    const suppliedToken = url.searchParams.get("token") || "";
    if (!validRoomCode(code) || !name) return json({ error: "bad_join" }, 400);
    const meta = await this.meta();
    if (!meta || meta.code !== code || meta.expiresAt <= Date.now())
      return json({ error: "room_not_found" }, 404);

    const suppliedHash = suppliedToken ? await hash(suppliedToken) : "";
    let identity = suppliedHash ? meta.identities[suppliedHash] : null;
    const isOwnerClaim = suppliedHash && suppliedHash === meta.ownerTokenHash;
    if (!identity) {
      /* Only the creator token may claim OWNER. A guest who joins
         before the creator must never inherit the engine role. */
      if (Object.keys(meta.identities).length >= MAX_IDENTITIES)
        return json({ error: "room_full" }, 409);
      identity = { id: crypto.randomUUID(), name,
        role: isOwnerClaim ? "OWNER" : "GUEST" };
      if (identity.role === "OWNER") meta.ownerId = identity.id;
      const reconnectToken = isOwnerClaim ? suppliedToken : token();
      meta.identities[await hash(reconnectToken)] = identity;
      identity.reconnectToken = reconnectToken;
      await this.ctx.storage.put("meta", meta);
    } else {
      identity = { ...identity, name,
        role: identity.id === meta.ownerId ? "OWNER" : "GUEST",
        reconnectToken: suppliedToken };
      meta.identities[suppliedHash] = { id: identity.id, name, role: identity.role };
      await this.ctx.storage.put("meta", meta);
    }
    const others = this.sockets().filter(x => x.attachment.id !== identity.id);
    if (others.length >= MAX_PARTICIPANTS) return json({ error: "room_full" }, 409);
    /* A reconnect replaces the stale socket for the same identity. */
    for (const old of this.sockets())
      if (old.attachment.id === identity.id) { try { old.ws.close(4001, "reconnected"); } catch {} }

    const pair = new WebSocketPair();
    const [client, server] = Object.values(pair);
    this.ctx.acceptWebSocket(server);
    server.serializeAttachment({ id: identity.id, name, role: identity.role,
      windowStart: Date.now(), count: 0 });
    this.send(server, { cmd: "ME", proto: ROOMS_PROTO, data: { id: identity.id, role: identity.role },
      roomCode: code, reconnectToken: identity.reconnectToken });
    this.send(server, { cmd: "READY" });
    this.broadcastList();
    return new Response(null, { status: 101, webSocket: client });
  }
  async webSocketMessage(ws, raw) {
    const sender = ws.deserializeAttachment();
    if (!sender?.id) return;
    const now = Date.now();
    if (now - sender.windowStart > 60000) { sender.windowStart = now; sender.count = 0; }
    if (++sender.count > 180) { ws.close(4008, "rate_limited"); return; }
    ws.serializeAttachment(sender);
    const parsed = parseClientMessage(typeof raw === "string" ? raw : "");
    if (!parsed.ok) { this.send(ws, { cmd: "ERROR", error: parsed.error }); return; }
    if (parsed.msg.cmd === "PING") { this.send(ws, { cmd: "PONG" }); return; }
    if (parsed.msg.cmd === "READY") { this.send(ws, { cmd: "READY" }); this.broadcastList(); return; }
    const meta = await this.meta();
    if (!meta || meta.expiresAt <= now) { ws.close(4002, "room_expired"); return; }
    const decision = routeDecision({ sender, recipients: parsed.recipients,
      data: parsed.msg.data, ownerId: meta.ownerId });
    if (!decision.ok) { this.send(ws, { cmd: "ERROR", error: decision.error }); return; }
    const wanted = new Set(decision.recipients);
    for (const peer of this.sockets())
      if (wanted.has(peer.attachment.id))
        this.send(peer.ws, { cmd: "MESSAGE", from: sender.id, data: parsed.msg.data });
  }
  async webSocketClose(ws) {
    try { ws.close(); } catch {}
    /* Owner identity survives for reconnect; the game pauses meanwhile,
       matching the approved Free4Talk owner-leave behaviour. */
    setTimeout(() => this.broadcastList(), 0);
  }
  async webSocketError() { this.broadcastList(); }
  async alarm() {
    for (const { ws } of this.sockets()) { try { ws.close(4002, "room_expired"); } catch {} }
    await this.ctx.storage.deleteAll();
  }
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === "/api/health") return json({ ok: true, service: "domino-rooms", version: ROOMS_VERSION, proto: ROOMS_PROTO });
    if (url.pathname === "/api/rooms" && request.method === "POST") {
      for (let attempt = 0; attempt < 12; attempt++) {
        const code = makeRoomCode(() => crypto.getRandomValues(new Uint32Array(1))[0] / 4294967296);
        const stub = env.ROOMS.get(env.ROOMS.idFromName(code));
        const res = await stub.fetch("https://room.internal/internal/claim", {
          method: "POST", headers: { "content-type": "application/json" },
          body: JSON.stringify({ code }) });
        if (res.ok) return res;
      }
      return json({ error: "code_unavailable" }, 503);
    }
    if (url.pathname === "/ws") {
      if (!validProto(url.searchParams.get("proto")))
        return json({ error: "proto_mismatch", proto: ROOMS_PROTO }, 426);
      const code = url.searchParams.get("code") || "";
      if (!validRoomCode(code)) return json({ error: "bad_code" }, 400);
      return env.ROOMS.get(env.ROOMS.idFromName(code)).fetch(request);
    }
    if (env.ASSETS) return env.ASSETS.fetch(request);
    return json({ error: "not_found" }, 404);
  }
};

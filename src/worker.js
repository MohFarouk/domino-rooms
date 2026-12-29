import { MAX_PARTICIPANTS, OWNER_GRACE_MS, ROOM_TTL_MS, cleanDisplayName, makeRoomCode,
  parseClientMessage, participantList, routeDecision, snapshotDecision, electSuccessor,
  validRoomCode, MAX_IDENTITIES, ROOMS_VERSION, ROOMS_PROTO, validProto } from "./room-core.js";

const json = (body, status = 200) => new Response(JSON.stringify(body), {
  status, headers: { "content-type": "application/json; charset=utf-8",
    "cache-control": "no-store", "x-content-type-options": "nosniff" } });
const token = () => crypto.randomUUID().replaceAll("-", "") + crypto.randomUUID().replaceAll("-", "");
async function hash(value) {
  const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(String(value)));
  return [...new Uint8Array(bytes)].map(b => b.toString(16).padStart(2, "0")).join("");
}

export class DominoRoom {
  constructor(ctx, env) {
    this.ctx = ctx; this.env = env;
    this.queue = Promise.resolve();
  }
  /* Durable Object handlers interleave at every await. Serialize
     every mutating entry point (claim, join, message, close,
     alarm) on one promise chain so election, snapshot writes,
     joins, and leaves cannot race each other: one election wins,
     epoch increments once, and the snapshot reaches one socket. */
  runExclusive(fn) {
    const result = this.queue.then(fn, fn);
    this.queue = result.then(() => {}, () => {});
    return result;
  }
  async meta() { return await this.ctx.storage.get("meta"); }
  sockets() {
    return this.ctx.getWebSockets().map(ws => ({ ws, attachment: ws.deserializeAttachment() }))
      .filter(x => x.attachment?.id);
  }
  send(ws, data) { try { ws.send(JSON.stringify(data)); } catch {} }
  broadcastList(meta) {
    const participants = participantList(this.sockets()).map(p => ({
      ...p, role: meta && p.id === meta.ownerId ? "OWNER" : "GUEST" }));
    for (const { ws } of this.sockets())
      this.send(ws, { cmd: "PARTICIPANT_LIST", participants,
        ownerId: meta?.ownerId || null, ownerEpoch: meta?.ownerEpoch || 0 });
  }
  async scheduleAlarm(meta) {
    let at = meta.expiresAt;
    if (meta.ownerAbsentSince && meta.electionAt) at = Math.min(at, meta.electionAt);
    try { await this.ctx.storage.setAlarm(at); } catch {}
  }
  /* Atomic successor election. One winner, epoch increments, the
     owner token rotates so the old owner can never reclaim the
     engine, and the escrow snapshot goes to that one socket. */
  async elect(meta, now = Date.now()) {
    if (!meta || meta.expiresAt <= now) return null;
    const snapshot = await this.ctx.storage.get("snapshot");
    const joinSeq = {};
    for (const identity of Object.values(meta.identities || {}))
      if (identity?.id) joinSeq[identity.id] = identity.seq ?? Number.MAX_SAFE_INTEGER;
    const connectedIds = this.sockets().map(x => x.attachment.id);
    const winner = electSuccessor({ connectedIds, joinSeq,
      snapshot: snapshot ? { controllerId: snapshot.controllerId,
        seatedIds: snapshot.seatedIds, playerIds: snapshot.playerIds,
        viewerIds: snapshot.viewerIds } : null,
      oldOwnerId: meta.ownerId });
    if (!winner) {
      meta.electionAt = now + 5000; /* retry when a seated player returns */
      await this.ctx.storage.put("meta", meta);
      await this.scheduleAlarm(meta);
      return null;
    }
    const previousOwnerId = meta.ownerId;
    meta.ownerId = winner;
    meta.ownerEpoch = (meta.ownerEpoch || 1) + 1;
    meta.ownerAbsentSince = null;
    meta.electionAt = null;
    meta.ownerLeft = false;
    const ownerToken = token();
    meta.ownerTokenHash = await hash(ownerToken);
    await this.ctx.storage.put("meta", meta);
    await this.scheduleAlarm(meta);
    for (const { ws, attachment } of this.sockets()) {
      attachment.role = attachment.id === winner ? "OWNER" : "GUEST";
      try { ws.serializeAttachment(attachment); } catch {}
    }
    for (const { ws, attachment } of this.sockets()) {
      if (attachment.id === winner)
        this.send(ws, { cmd: "OWNER_ELECTED", ownerId: winner,
          ownerEpoch: meta.ownerEpoch, previousOwnerId, ownerToken,
          snapshot: snapshot ? snapshot.snapshot : null });
      else
        this.send(ws, { cmd: "OWNER_CHANGED", ownerId: winner,
          ownerEpoch: meta.ownerEpoch, previousOwnerId });
    }
    this.broadcastList(meta);
    return winner;
  }
  async ownerGone(meta, explicit, now = Date.now(), excludeId = null) {
    if (!meta || meta.expiresAt <= now) return;
    if (this.sockets().some(x => x.attachment.id === meta.ownerId && x.attachment.id !== excludeId)) return;
    if (explicit) {
      meta.ownerAbsentSince = now;
      meta.ownerLeft = true;
      meta.electionAt = now;
      await this.ctx.storage.put("meta", meta);
      await this.elect(meta, now);
      return;
    }
    if (!meta.ownerAbsentSince) {
      meta.ownerAbsentSince = now;
      meta.electionAt = now + OWNER_GRACE_MS;
      await this.ctx.storage.put("meta", meta);
      await this.scheduleAlarm(meta);
    }
  }
  fetch(request) { return this.runExclusive(() => this.fetchLocked(request)); }
  async fetchLocked(request) {
    const url = new URL(request.url);
    if (url.pathname === "/internal/claim" && request.method === "POST") {
      const now = Date.now(), old = await this.meta();
      if (old && old.expiresAt > now) return json({ ok: false }, 409);
      const body = await request.json().catch(() => ({}));
      if (!validRoomCode(body.code)) return json({ ok: false }, 400);
      const ownerToken = token();
      const meta = { code: body.code, ownerId: null, ownerEpoch: 1,
        ownerAbsentSince: null, electionAt: null, ownerLeft: false, nextSeq: 1,
        ownerTokenHash: await hash(ownerToken), createdAt: now,
        expiresAt: now + ROOM_TTL_MS, identities: {} };
      await this.ctx.storage.delete("snapshot");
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
    const suppliedDevice = (url.searchParams.get("device") || "").slice(0, 128);
    if (!validRoomCode(code) || !name) return json({ error: "bad_join" }, 400);
    const meta = await this.meta();
    if (!meta || meta.code !== code || meta.expiresAt <= Date.now())
      return json({ error: "room_not_found" }, 404);
    meta.ownerEpoch = meta.ownerEpoch || 1;
    meta.nextSeq = meta.nextSeq || 1;
    const deviceHash = suppliedDevice ? await hash(code + ":" + suppliedDevice) : null;

    const suppliedHash = suppliedToken ? await hash(suppliedToken) : "";
    let identity = suppliedHash ? meta.identities[suppliedHash] : null;
    const isOwnerClaim = suppliedHash && suppliedHash === meta.ownerTokenHash;
    let ownerReclaim = false;
    if (!identity) {
      /* Only the current owner token may claim OWNER. A guest who
         joins before the creator, and a replaced old owner whose
         token rotated away, never inherit the engine role. */
      if (Object.keys(meta.identities).length >= MAX_IDENTITIES)
        return json({ error: "room_full" }, 409);
      identity = { id: crypto.randomUUID(), name, seq: meta.nextSeq++,
        role: isOwnerClaim ? "OWNER" : "GUEST" };
      if (identity.role === "OWNER") meta.ownerId = identity.id;
      const reconnectToken = isOwnerClaim ? suppliedToken : token();
      meta.identities[await hash(reconnectToken)] = { id: identity.id, name,
        role: identity.role, seq: identity.seq, deviceHash };
      identity.reconnectToken = reconnectToken;
      await this.ctx.storage.put("meta", meta);
    } else {
      const wasAbsentOwner = identity.id === meta.ownerId && !!meta.ownerAbsentSince;
      const duplicateOwner = identity.id === meta.ownerId &&
        this.sockets().some(x => x.attachment.id === identity.id);
      identity = { ...identity, name,
        role: identity.id === meta.ownerId ? "OWNER" : "GUEST",
        seq: identity.seq ?? meta.nextSeq++,
        reconnectToken: suppliedToken };
      meta.identities[suppliedHash] = { id: identity.id, name, role: identity.role,
        seq: identity.seq, deviceHash };
      if (wasAbsentOwner || duplicateOwner) {
        /* Refresh reclaim (or a duplicate owner tab): fence the
           previous session with a fresh epoch. Guests accept the
           same owner at a larger epoch and resync from state. */
        ownerReclaim = true;
        meta.ownerEpoch += 1;
        meta.ownerAbsentSince = null;
        meta.electionAt = null;
        meta.ownerLeft = false;
      }
      await this.ctx.storage.put("meta", meta);
      if (ownerReclaim) await this.scheduleAlarm(meta);
    }
    const others = this.sockets().filter(x => x.attachment.id !== identity.id);
    if (others.length >= MAX_PARTICIPANTS) return json({ error: "room_full" }, 409);
    /* A reconnect replaces the stale socket for the same identity,
       so a refresh returns to the same seat by token. */
    for (const old of this.sockets())
      if (old.attachment.id === identity.id) { try { old.ws.close(4001, "reconnected"); } catch {} }

    const pair = new WebSocketPair();
    const [client, server] = Object.values(pair);
    this.ctx.acceptWebSocket(server);
    server.serializeAttachment({ id: identity.id, name, role: identity.role,
      deviceHash, windowStart: Date.now(), count: 0 });
    const snapshot = identity.role === "OWNER"
      ? await this.ctx.storage.get("snapshot") : null;
    this.send(server, { cmd: "ME", proto: ROOMS_PROTO,
      data: { id: identity.id, role: identity.role },
      ownerId: meta.ownerId, ownerEpoch: meta.ownerEpoch,
      ownerReclaim,
      snapshot: snapshot ? snapshot.snapshot : null,
      roomCode: code, reconnectToken: identity.reconnectToken });
    this.send(server, { cmd: "READY" });
    if (ownerReclaim)
      for (const { ws, attachment } of this.sockets())
        if (attachment.id !== identity.id)
          this.send(ws, { cmd: "OWNER_CHANGED", ownerId: meta.ownerId,
            ownerEpoch: meta.ownerEpoch, previousOwnerId: meta.ownerId });
    this.broadcastList(meta);
    /* A seated player returning after the grace can trigger the
       election the alarm could not complete without them. */
    if (meta.ownerAbsentSince && meta.electionAt && Date.now() >= meta.electionAt &&
        identity.id !== meta.ownerId)
      await this.elect(meta);
    return new Response(null, { status: 101, webSocket: client });
  }
  webSocketMessage(ws, raw) {
    return this.runExclusive(() => this.webSocketMessageLocked(ws, raw));
  }
  async webSocketMessageLocked(ws, raw) {
    const sender = ws.deserializeAttachment();
    if (!sender?.id) return;
    const now = Date.now();
    if (now - sender.windowStart > 60000) { sender.windowStart = now; sender.count = 0; }
    if (++sender.count > 600) { ws.close(4008, "rate_limited"); return; }
    ws.serializeAttachment(sender);
    const parsed = parseClientMessage(typeof raw === "string" ? raw : "");
    if (!parsed.ok) {
      if (parsed.cmd === "SNAPSHOT") {
        const meta = await this.meta();
        const existing = await this.ctx.storage.get("snapshot");
        this.send(ws, { cmd: "SNAPSHOT_REJECTED", error: parsed.error,
          epoch: meta?.ownerEpoch || parsed.epoch,
          snapSeq: parsed.snapSeq,
          storedEpoch: existing?.epoch || null,
          storedSnapSeq: existing?.snapSeq || 0 });
      } else this.send(ws, { cmd: "ERROR", error: parsed.error });
      return;
    }
    const meta0 = await this.meta();
    if (parsed.msg.cmd === "PING") {
      this.send(ws, { cmd: "PONG" });
      if (meta0?.ownerAbsentSince && meta0.electionAt && now >= meta0.electionAt &&
          sender.id !== meta0.ownerId) await this.elect(meta0, now);
      return;
    }
    const meta = meta0;
    if (!meta || meta.expiresAt <= now) { ws.close(4002, "room_expired"); return; }
    meta.ownerEpoch = meta.ownerEpoch || 1;
    if (parsed.msg.cmd === "READY") { this.send(ws, { cmd: "READY" }); this.broadcastList(meta);
      if (meta.ownerAbsentSince && meta.electionAt && now >= meta.electionAt &&
          sender.id !== meta.ownerId) await this.elect(meta, now);
      return; }
    if (parsed.msg.cmd === "LEAVE") {
      try { ws.close(1000, "leave"); } catch {}
      if (sender.id === meta.ownerId) await this.ownerGone(meta, true, now, sender.id);
      else setTimeout(() => this.broadcastList(meta), 0);
      return;
    }
    if (parsed.msg.cmd === "SNAPSHOT") {
      const existing = await this.ctx.storage.get("snapshot");
      const decision = snapshotDecision({ senderId: sender.id,
        ownerId: meta.ownerId, ownerEpoch: meta.ownerEpoch,
        msg: parsed.msg, existing });
      if (!decision.ok) {
        this.send(ws, { cmd: "SNAPSHOT_REJECTED", error: decision.error,
          epoch: meta.ownerEpoch, snapSeq: parsed.msg.snapSeq,
          storedEpoch: existing?.epoch || null,
          storedSnapSeq: existing?.snapSeq || 0 });
        return;
      }
      if (decision.duplicate) {
        this.send(ws, { cmd: "SNAPSHOT_ACK", epoch: parsed.msg.epoch,
          snapSeq: parsed.msg.snapSeq, duplicate: true });
        return;
      }
      const snap = parsed.msg.snapshot;
      await this.ctx.storage.put("snapshot", {
        epoch: parsed.msg.epoch, snapSeq: parsed.msg.snapSeq, savedAt: now,
        controllerId: typeof snap.controllerId === "string" ? snap.controllerId : null,
        seatedIds: Array.isArray(snap.seatedIds) ? snap.seatedIds.filter(x => typeof x === "string").slice(0, 4) : [],
        playerIds: Array.isArray(snap.playerIds) ? snap.playerIds.filter(x => typeof x === "string").slice(0, 32) : [],
        viewerIds: snap.choices && typeof snap.choices === "object"
          ? Object.keys(snap.choices).filter(id => snap.choices[id] === "viewer").slice(0, 32) : [],
        snapshot: snap });
      this.send(ws, { cmd: "SNAPSHOT_ACK", epoch: parsed.msg.epoch,
        snapSeq: parsed.msg.snapSeq });
      return;
    }
    const decision = routeDecision({ sender, recipients: parsed.recipients,
      data: parsed.msg.data, ownerId: meta.ownerId, ownerEpoch: meta.ownerEpoch });
    if (!decision.ok) { this.send(ws, { cmd: "ERROR", error: decision.error }); return; }
    const wanted = new Set(decision.recipients);
    for (const peer of this.sockets())
      if (wanted.has(peer.attachment.id))
        this.send(peer.ws, { cmd: "MESSAGE", from: sender.id, data: parsed.msg.data });
  }
  webSocketClose(ws) {
    return this.runExclusive(() => this.webSocketCloseLocked(ws));
  }
  async webSocketCloseLocked(ws) {
    const sender = ws.deserializeAttachment();
    try { ws.close(); } catch {}
    const meta = await this.meta();
    if (!meta) return;
    /* The closing socket may still be listed; ownerGone checks for
       another live socket of the same identity before starting
       the refresh grace. Explicit leave elects at once, a refresh
       or drop gets OWNER_GRACE_MS to reclaim the same seat. */
    if (sender?.id === meta.ownerId) await this.ownerGone(meta, false, Date.now(), sender.id);
    this.broadcastList(meta);
  }
  webSocketError(ws) { return this.webSocketClose(ws); }
  alarm() { return this.runExclusive(() => this.alarmLocked()); }
  async alarmLocked() {
    const meta = await this.meta();
    const now = Date.now();
    if (!meta || meta.expiresAt <= now) {
      for (const { ws } of this.sockets()) { try { ws.close(4002, "room_expired"); } catch {} }
      await this.ctx.storage.deleteAll(); /* snapshot dies with the room */
      return;
    }
    if (meta.ownerAbsentSince && meta.electionAt && now >= meta.electionAt) {
      await this.elect(meta, now);
      return;
    }
    await this.scheduleAlarm(meta);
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

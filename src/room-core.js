export const MAX_MESSAGE_BYTES = 65536;
export const MAX_SNAPSHOT_BYTES = 262144;
export const MAX_PARTICIPANTS = 32;
export const ROOM_TTL_MS = 2 * 60 * 60 * 1000;
export const OWNER_GRACE_MS = 18000;
export const ROOMS_VERSION = "3.4.1";
export const ROOMS_PROTO = 2;
export function validProto(value) { return String(value ?? "") === String(ROOMS_PROTO); }
export const MAX_IDENTITIES = 128;

export function cleanDisplayName(value) {
  const cleaned = String(value ?? "")
    .replace(/[\u0000-\u001f\u007f<>&"']/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  return Array.from(cleaned).slice(0, 20).join("");
}
export function validRoomCode(value) { return /^\d{6}$/.test(String(value ?? "")); }
export function makeRoomCode(random = Math.random) {
  return String(Math.floor(random() * 1000000)).padStart(6, "0");
}
export function parseClientMessage(raw) {
  if (typeof raw !== "string") return { ok: false, error: "message_size" };
  const bytes = new TextEncoder().encode(raw).length;
  if (bytes > MAX_SNAPSHOT_BYTES) {
    /* Identify an oversize snapshot from its small header without
       parsing the whole payload, so the engine gets a targeted
       SNAPSHOT_REJECTED and stops retrying the same state. */
    const head = raw.slice(0, 2048);
    if (/"cmd"\s*:\s*"SNAPSHOT"/.test(head)) {
      const epoch = Number(head.match(/"epoch"\s*:\s*(\d+)/)?.[1]) || null;
      const snapSeq = Number(head.match(/"snapSeq"\s*:\s*(\d+)/)?.[1]) || null;
      return { ok: false, error: "snapshot_too_large", cmd: "SNAPSHOT", epoch, snapSeq };
    }
    return { ok: false, error: "message_size" };
  }
  let msg;
  try { msg = JSON.parse(raw); } catch { return { ok: false, error: "bad_json" }; }
  if (!msg || typeof msg !== "object" || Array.isArray(msg)) return { ok: false, error: "bad_shape" };
  if (msg.cmd === "READY" || msg.cmd === "PING" || msg.cmd === "LEAVE") return { ok: true, msg };
  if (bytes > MAX_MESSAGE_BYTES && msg.cmd !== "SNAPSHOT")
    return { ok: false, error: "message_size" };
  if (msg.cmd === "SNAPSHOT") {
    if (!Number.isInteger(msg.epoch) || msg.epoch < 1 ||
        !Number.isInteger(msg.snapSeq) || msg.snapSeq < 1 ||
        !msg.snapshot || typeof msg.snapshot !== "object" || Array.isArray(msg.snapshot) ||
        msg.snapshot.snapSeq !== msg.snapSeq)
      return { ok: false, error: "bad_snapshot" };
    return { ok: true, msg };
  }
  if (msg.cmd !== "MESSAGE" || typeof msg.to !== "string" || !msg.data ||
      typeof msg.data !== "object" || Array.isArray(msg.data))
    return { ok: false, error: "bad_message" };
  const recipients = [...new Set(msg.to.split("|").filter(Boolean))];
  if (!recipients.length || recipients.length > MAX_PARTICIPANTS)
    return { ok: false, error: "bad_recipients" };
  return { ok: true, msg, recipients };
}
/* The game engine runs on one participant device at a time: the
   room creator first, then an elected successor if that device
   leaves or stays away past the refresh grace. Cloudflare is the
   trusted room broker: it assigns identities, enforces who may
   send each message type, holds the latest authoritative snapshot
   in escrow for takeover, and never broadcasts a private HAND.
   The snapshot is released only to the current owner (refresh
   reclaim) or to the one elected successor, never to guests.
   Plain escrow rationale: private HAND messages already pass
   through this broker in plaintext for routing, so client-side
   snapshot encryption with a broker-released key would not hide
   hands from the broker in this architecture. The added risk is
   persistence at rest, bounded by the two-hour room life,
   successor-only release, and deletion at expiry. */
/* Public payloads must not smuggle a private hand under any nested
   key (state.players[].hand, hands, boneyard order, ...). */
export function containsPrivateHand(value, depth = 0) {
  if (!value || typeof value !== "object" || depth > 12) return false;
  for (const [key, child] of Object.entries(value)) {
    if (/^(hand|hands|boneyard|deck|tiles)$/i.test(key) &&
        child !== null && child !== undefined &&
        !(Array.isArray(child) && child.length === 0) &&
        typeof child !== "number") return true;
    if (containsPrivateHand(child, depth + 1)) return true;
  }
  return false;
}
export function routeDecision({ sender, recipients, data, ownerId, ownerEpoch }) {
  if (!sender?.id || !data?.type) return { ok: false, error: "bad_sender" };
  const isOwner = sender.id === ownerId;
  if (data.type === "INTENT") {
    if (isOwner) return { ok: false, error: "owner_intent" };
    /* Intents are bound to the current owner and epoch. Bootstrap
       joinChoice/hello may carry a null epoch before the first
       lobby lands; anything naming a stale owner or epoch dies. */
    if (data.ownerId && data.ownerId !== ownerId)
      return { ok: false, error: "stale_owner" };
    if (data.ownerEpoch != null && ownerEpoch != null &&
        data.ownerEpoch !== ownerEpoch)
      return { ok: false, error: "stale_epoch" };
    return { ok: true, recipients: [ownerId] };
  }
  if (!isOwner) return { ok: false, error: "owner_only" };
  /* Epoch fencing: a replaced owner (or a duplicate stale tab of
     the same owner) can no longer broadcast state or hands. */
  if (ownerEpoch != null && data.ownerEpoch !== ownerEpoch)
    return { ok: false, error: "stale_epoch" };
  if (data.type === "HAND") {
    if (recipients.length !== 1 || recipients[0] === ownerId)
      return { ok: false, error: "hand_target" };
    if (data.recipientId !== recipients[0]) return { ok: false, error: "hand_recipient" };
    return { ok: true, recipients };
  }
  if (data.type === "STATE") {
    if (!data.state || data.state.hand !== null || containsPrivateHand(data.state))
      return { ok: false, error: "state_hand" };
    return { ok: true, recipients: recipients.filter(id => id !== ownerId) };
  }
  if (["LOBBY", "START_CONFIRM"].includes(data.type)) {
    if (containsPrivateHand(data)) return { ok: false, error: "state_hand" };
    return { ok: true, recipients: recipients.filter(id => id !== ownerId) };
  }
  return { ok: false, error: "unknown_type" };
}
/* Snapshot escrow acceptance: current owner only, current epoch
   only, snapSeq strictly monotonic across epochs so a delayed,
   replayed, or lower-sequence successor snapshot can never roll
   the table backwards. An exact retry of the stored snapshot is
   acknowledged again, because its first ACK may have been lost;
   the same sequence with different content is stale. */
export function snapshotDecision({ senderId, ownerId, ownerEpoch, msg, existing }) {
  if (senderId !== ownerId) return { ok: false, error: "owner_only" };
  if (msg.epoch !== ownerEpoch) return { ok: false, error: "stale_epoch" };
  if (existing && existing.epoch === msg.epoch &&
      existing.snapSeq === msg.snapSeq &&
      JSON.stringify(existing.snapshot) === JSON.stringify(msg.snapshot))
    return { ok: true, duplicate: true };
  if (existing && msg.snapSeq <= existing.snapSeq)
    return { ok: false, error: "stale_snapshot" };
  return { ok: true };
}
/* Successor election: the current controller first, then seated
   players (or lobby player choices) in join order. Viewers and
   computer seats never become the engine. With no snapshot yet
   (owner vanished before the first snapshot) the earliest joined
   connected guest takes over a fresh lobby. */
export function electSuccessor({ connectedIds, joinSeq, snapshot, oldOwnerId }) {
  const connected = [...new Set(connectedIds || [])].filter(id => id && id !== oldOwnerId);
  if (!connected.length) return null;
  let eligible = connected;
  if (snapshot) {
    const seated = new Set(snapshot.seatedIds || []);
    const players = new Set(snapshot.playerIds || []);
    eligible = connected.filter(id => seated.has(id) || players.has(id));
    if (!eligible.length) {
      /* A guest who joined after the last snapshot, or whose
         joinChoice was lost, is unconfirmed, not a viewer. Never
         strand the room: elect the earliest connected guest who
         did not explicitly choose viewer. */
      const viewers = new Set(snapshot.viewerIds || []);
      eligible = connected.filter(id => !viewers.has(id));
      if (!eligible.length) return null;
    }
    if (snapshot.controllerId && eligible.includes(snapshot.controllerId))
      return snapshot.controllerId;
  }
  const seq = id => (joinSeq && Number.isInteger(joinSeq[id]) ? joinSeq[id] : Number.MAX_SAFE_INTEGER);
  return eligible.slice().sort((a, b) => seq(a) - seq(b) || String(a).localeCompare(String(b)))[0];
}
export function participantList(sockets) {
  const seen = new Map();
  for (const s of sockets) {
    const a = s.attachment;
    if (a?.id) seen.set(a.id, { id: a.id, role: a.role, name: a.name,
      deviceHash: a.deviceHash || null });
  }
  const list = [...seen.values()];
  /* Same-device marker: duplicates from one browser profile share
     a device id. Only a room-scoped group label leaves the broker,
     never the device id itself, and only when a duplicate is
     actually connected. Soft warning only, nobody is blocked. */
  const counts = new Map();
  for (const p of list) if (p.deviceHash) counts.set(p.deviceHash, (counts.get(p.deviceHash) || 0) + 1);
  return list.map(p => ({ id: p.id, role: p.role, name: p.name,
    deviceGroup: p.deviceHash && counts.get(p.deviceHash) > 1 ? p.deviceHash.slice(0, 8) : null }));
}

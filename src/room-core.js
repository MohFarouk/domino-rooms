export const MAX_MESSAGE_BYTES = 65536;
export const MAX_PARTICIPANTS = 32;
export const ROOM_TTL_MS = 2 * 60 * 60 * 1000;
export const ROOMS_VERSION = "3.3.5";
export const ROOMS_PROTO = 1;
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
  if (typeof raw !== "string" || new TextEncoder().encode(raw).length > MAX_MESSAGE_BYTES)
    return { ok: false, error: "message_size" };
  let msg;
  try { msg = JSON.parse(raw); } catch { return { ok: false, error: "bad_json" }; }
  if (!msg || typeof msg !== "object" || Array.isArray(msg)) return { ok: false, error: "bad_shape" };
  if (msg.cmd === "READY" || msg.cmd === "PING") return { ok: true, msg };
  if (msg.cmd !== "MESSAGE" || typeof msg.to !== "string" || !msg.data ||
      typeof msg.data !== "object" || Array.isArray(msg.data))
    return { ok: false, error: "bad_message" };
  const recipients = [...new Set(msg.to.split("|").filter(Boolean))];
  if (!recipients.length || recipients.length > MAX_PARTICIPANTS)
    return { ok: false, error: "bad_recipients" };
  return { ok: true, msg, recipients };
}
/* The approved game engine remains on the room creator's device,
   exactly as on Free4Talk. Cloudflare is the trusted room broker:
   it assigns identities, enforces who may send each message type,
   and never broadcasts a private HAND. */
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
export function routeDecision({ sender, recipients, data, ownerId }) {
  if (!sender?.id || !data?.type) return { ok: false, error: "bad_sender" };
  const isOwner = sender.id === ownerId;
  if (data.type === "INTENT") {
    if (isOwner) return { ok: false, error: "owner_intent" };
    return { ok: true, recipients: [ownerId] };
  }
  if (!isOwner) return { ok: false, error: "owner_only" };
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
export function participantList(sockets) {
  const seen = new Map();
  for (const s of sockets) {
    const a = s.attachment;
    if (a?.id) seen.set(a.id, { id: a.id, role: a.role, name: a.name });
  }
  return [...seen.values()];
}

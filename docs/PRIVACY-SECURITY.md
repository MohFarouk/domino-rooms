# Privacy and security

## What exists, and for how long

- No account, registration, ads, analytics, or tracking added by
  Domino Rooms.
- A room lives at most two hours. It holds: entered display
  names (sanitized, 20 code points max), participant IDs the
  server assigns, reconnect tokens stored **hashed**, a hashed
  same-browser marker used only to warn about duplicate players
  from one browser, and the latest authoritative table snapshot
  held in escrow so the game survives the owner leaving. The
  snapshot is released only to the current owner on refresh
  reclaim or to the one elected successor, and is deleted when
  the room expires. It is stored plain, not encrypted: private
  HAND messages already pass through the broker in plaintext for
  routing, so snapshot encryption with a broker-released key
  would not hide hands from the broker in this architecture.
  The added risk is persistence at rest, bounded by the
  two-hour room life, successor-only release, and deletion at
  expiry.
- Your browser keeps its reconnect token in `sessionStorage`;
  language/difficulty preferences may be stored locally.
- Cloudflare processes ordinary connection data under its own
  policies; Domino Rooms does not control that processing.

## Hand privacy

- Public state never carries a private hand or boneyard order;
  the broker deep-scans public payloads and rejects smuggled
  private data under any key.
- A private hand is delivered only to its one named recipient.
- Spectators receive the chain, names, scores, counts, and turn -
  never hands. Hands are revealed only at round/match end, as
  the rules require.

## Trust model (read this)

The current owner's browser is the game engine and necessarily
holds the full match state - the same model as the Free4Talk
version. The server enforces identity, permissions, protocol
version, size/rate limits, and routing, so guests cannot forge
state or read other hands through the broker. It is **not**
anti-cheat against a modified or malicious owner client. Play
with people you trust, as you would at a real ahwa table.

## Abuse bounds

Six-digit room codes with join rate limiting, participant and
identity caps, message size caps, per-socket rate limits, exact
Origin checks, and a protocol-version handshake that tells stale
cached clients to refresh instead of joining.

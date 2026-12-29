# Privacy and security

## What exists, and for how long

- No account, registration, ads, analytics, or tracking added by
  Domino Rooms.
- A room lives at most two hours. It holds: entered display
  names (sanitized, 20 code points max), participant IDs the
  server assigns, and reconnect tokens stored **hashed**.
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

The room creator's browser is the game engine and necessarily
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

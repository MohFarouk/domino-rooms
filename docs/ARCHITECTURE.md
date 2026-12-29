# Architecture

Domino Rooms reuses the approved Free4Talk Domino game unchanged
(rules, UI, sound, layout) and replaces only the transport:
Free4Talk `postMessage` becomes a Cloudflare Worker + Durable
Object room broker.

```text
Browser (one participant = game engine/OWNER)
   |  WebSocket intents/state
Cloudflare Worker  -- serves public/ client, /api/health,
   |                  /api/rooms, /ws upgrade, proto check
Durable Object (one per 6-digit room code, SQLite-backed)
   |  assigns IDs, enforces permissions, routes messages
Browsers (guests send intents; spectators receive public state)
```

## Pieces

- `src/worker.js` - HTTP entry: static assets, health, room
  creation/claim, WebSocket upgrade with exact Origin and
  `proto=2` checks before the room is touched.
- `src/room-core.js` - transport-independent room logic: identity
  and reconnect-token hashing, name sanitizing, message
  permission checks, private-hand routing rules. Unit-tested
  without Cloudflare.
- `tools/build-client.mjs` - generates `public/index.html` from
  the approved Free4Talk build with Rooms lobby/transport/
  name-entry patches; fails if a patch target is missing or
  duplicated.
- `wrangler.toml` - Worker `domino`, assets binding
  `ASSETS`, Durable Object binding `ROOMS` → `DominoRoom`,
  migration `v1` with `new_sqlite_classes` (Workers free plan).

## Message discipline

- Only the current owner token can claim the OWNER (engine) role.
- The engine snapshots the authoritative table to the Durable
  Object escrow on change and retries the exact snapshot until
  the broker ACKs its epoch and monotonic snapSeq. Stale or
  replayed sequences are rejected with the stored sequence.
  Every mutating Durable Object entry point is serialized, so
  concurrent election triggers produce one winner, one epoch
  increment, and one snapshot recipient. The escrow snapshot is
  plain: HAND messages already pass through the broker in
  plaintext for routing, so broker-released snapshot encryption
  would not hide hands from the broker here. Persistence at
  rest is bounded by successor-only release and room expiry.
  Refresh reclaim within 18 seconds
  restores the same seat; explicit leave or a longer absence
  elects one successor (controller, else earliest seated player,
  never a viewer or computer seat) with an incremented epoch.
  Only that successor receives the snapshot, the owner token
  rotates, and stale-epoch broadcasts are rejected.
- Guest intents are routed to the owner only; the owner validates
  turn, ownership, and legality before applying them.
- Public `STATE`/`LOBBY` payloads are deep-scanned: a private
  hand or boneyard order nested under any key is rejected. The
  legitimate round-end `revealedHands` stays allowed.
- Private `HAND` is accepted only for one named recipient;
  spectators never receive a hand.
- Size caps, participant/identity caps, and per-socket rate
  limits bound abuse; rooms expire after two hours.
- WebSocket Hibernation API: idle rooms hibernate with their
  sockets open, keeping the free plan viable.

## Known limitation

One participant browser is the engine and holds full match state,
exactly as in the Free4Talk version. A successor who takes over
necessarily holds every hand from that point, the same trust the
creator had. If no seated player is connected, takeover waits
until one returns. A fully server-authoritative engine would be
a separate rewrite and risks drifting from the approved logic,
so it is deliberately not how this version works.

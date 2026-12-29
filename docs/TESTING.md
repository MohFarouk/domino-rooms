# Testing

## Automated

```sh
npm ci
npm test
```

`npm test` rebuilds the client from the approved Free4Talk build
(failing on any missing/duplicated patch target) and runs the
Node test suite in `test/`. Rebuilding and the source-parity
tests expect that approved build as a sibling checkout
(`../free4talk/index.html`); the committed client is prebuilt, so
deployment does not depend on it:

- `room-core.test.js` - code claim exclusivity, intent routing,
  private-hand isolation, forged-state rejection, malformed and
  oversized messages, name/code bounds.
- `worker.test.js` - Worker entry behavior.
- `boundary-client.test.js` - generated client carries the
  leaver-grace/round-boundary seat rules and matches the current
  Free4Talk source hash, so it cannot silently go stale.
- `proto-name.test.js` - PROTO=2 accept/reject and client/server
  name-cleaning parity (Arabic, emoji, control/HTML characters).
- `lobby-ready.test.js` - READY queued once and flushed on socket
  open, lobby button visibility, short-screen lobby clipping.
- `profile-health-ready-reconnect.test.js` - name fallback,
  health-check behavior, READY per socket, reconnect caps.
- `end-card-room-panel.test.js` - end-card name rendering and
  the in-game room/share panel (v3.3.3).

Simulations are not proof of shared-state behavior; they guard
regressions, they do not replace real-room play.

## Manual (before sharing a new version)

With two real devices/networks:

1. `GET /api/health` returns `proto: 2` and the expected version.
2. Create a room; join by code and by share link; name-only entry
   with the code prefilled.
3. Play 2/3/4 modes and vs computer; check hand privacy from the
   guest and spectator seats; spectator hears game sound.
4. Phone portrait/landscape layout; Arabic and English.
5. Reconnect after refresh/drop; owner refresh reclaim, owner
   leave takeover by controller/seated player, and
   resumes; guest leave: 60-second grace, computer finishes the
   hand as Computer, seat opens only at the round boundary.

# Roadmap

## Done

- Standalone rooms on Cloudflare Workers free plan (v3.3.4 live
  at https://domino.mohfarouk.workers.dev/):
  six-digit codes, share links, entered names, play/spectate,
  reconnect, hand-privacy routing, protocol handshake.
- Same approved game as Free4Talk: modes, 101-point matches,
  Arabic/English, sounds, computer levels, leaver rule.

## Next

- Themed end-card names and the in-game room/share panel
  (leave/new room without reload), shipped in v3.3.3.
- Short public link: `domino.mohfarouk.workers.dev`.
- Two-real-device verification pass for every release, recorded
  in the changelog.

## Deliberately not planned

- Accounts, profiles, friends lists, or persistent rankings.
- Ads, purchases, or any paid feature.
- A server-authoritative engine rewrite: it risks drifting from
  the approved game logic; the owner-browser model is documented
  in [PRIVACY-SECURITY.md](PRIVACY-SECURITY.md).

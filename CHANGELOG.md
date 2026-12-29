# Changelog

## 3.4.2 - 2026-12-29

- How to Play now teaches the game before the modes: the 28-tile set, seven halves for every number, a three-step turn, counting, passes, doubles, open and closed ends, partner table talk, blocked hands, and scoring to 101. Egyptian number and double names stay, with their cafe flavor explained. Modes and cafe rules are shorter. No game logic changed.

## 3.4.1 - 2026-12-29

- Fixed live owner takeover: engine epoch now follows the server epoch, per-message rejections no longer reopen the entry overlay, election falls back to an unconfirmed connected guest instead of stranding the room, guests ping so a due election runs even if an alarm is delayed, larger snapshots are accepted, and same-device detection also uses a cookie fallback. A full room is a fatal entry error with a clear message, and an oversize snapshot returns a targeted rejection so the engine stops retrying that exact state.

All notable changes to Domino Rooms. Dates are Africa/Cairo.

## 3.4.0 - 2026-12-29

- Owner takeover: if the room owner refreshes, they reclaim the
  same seat and game within an 18 second grace. If they leave or
  stay away, the controller, else the earliest seated player,
  becomes the engine and the match continues. Viewers and computer
  seats never take over, and a replaced owner returns as a viewer.
- Manage table marks players who joined from the same browser
  with a same-device badge. Warning only, nobody is blocked.
- Snapshot escrow is ACK-confirmed with retry and monotonic
  sequence rejection. Concurrent election triggers are
  serialized to one successor.
- Protocol version 2.

## 3.3.9 - 2026-12-29

- Manage table names are fully visible and team arrangement allows tapping any two players to swap them before a four-player match, so every pairing is possible while partners stay opposite.

## 3.3.8 - 2026-12-29

- Team arrangement now shows both teams by player name,
  updates live for a guest controller, and swaps partners
  with one clear button. Partner stays opposite.

## 3.3.7 - 2026-12-29

- Teams: either winning teammate may open the next round;
  first valid play locks the opener and turn continues from
  that seat. 400ms dead window, AI teammate waits 1.8s,
  second opening play is a silent no-op.
- Controller can arrange partners in Manage table before a
  4-player match by swapping adjacent seats.
- Catalog highlights play and scoring at the top center and
  documents the team opener and partner arrangement.

- Phone in play: lobby rows (modes, difficulty, Name & room,
  Start, Manage) no longer sit over a running table eating
  half the screen. They collapse behind the header Controls
  toggle and reopen as a sheet. Header stays one compact row.
  PC layout, logic, sound, and restart unchanged.
- Restart button is shared with the Free4Talk source now;
  Rooms no longer adds a duplicate copy, and it shows during
  vs-computer play when a friend is waiting.

## 3.3.5 - 2026-12-29

- Phone lobby header is compact: modes in one row, counts share
  a row with Name & room, no extra full-width row eating half
  the screen. PC layout unchanged.
- Restart match button for the controller when a player is
  waiting and a computer seat exists: one confirmation starts a
  fresh match seating the waiting player instead of the
  computer. They never continue the computer hand.
- Free4Talk version untouched.

## 3.3.4 - 2026-12-29 (live)

Live at https://domino.mohfarouk.workers.dev/
(`/api/health` returns `proto: 1`, `version: "3.3.4"`).

- Language toggle now resyncs every Rooms label: the
  name-and-room button, help glyph, and computer-level
  accessibility label follow Arabic/English immediately.
- The footer room code no longer vanishes after toggling
  language in the lobby.
- No game logic, rules, sound, layout, lobby, controller,
  leaver, or share-panel behavior changed.

## 3.3.3 - 2026-12-29 (live)

Live at https://domino.mohfarouk.workers.dev/
(`/api/health` returns `proto: 1`, `version: "3.3.3"`).
The Worker was renamed to `domino` and the account subdomain
shortened to `mohfarouk` for a shorter, clearer share link;
the earlier `domino-rooms.moh-farouk-pro.workers.dev` address
is retired and no longer routes.

- End-of-round card: entered names render as themed text (gold
  title, dark-on-cream score) instead of an invisible dark plate.
- In-game room panel: current code and share link, copy code/link,
  native share with copy fallback, leave room, and new room -
  without reload or link editing.

## 3.3.2 - 2026-12-29

First public deployment on Cloudflare Workers free plan
(at the since-retired longer address).
(`/api/health` returns `proto: 1`, `version: "3.3.2"`).

- Standalone rooms: six-digit codes, share links with the code
  prefilled, entered names, play-or-spectate choice.
- Same approved game as the Free4Talk version: modes 1 vs computer
  / 2 / 3 / 4 teams, match to 101, Arabic/English, sounds,
  computer levels and pacing.
- Leaver rule: 60-second grace after leaving only, then the
  computer finishes the hand under the computer name; the seat
  opens only at the round boundary, never mid-round.
- Privacy routing: public state carries no private hand; private
  hands go to their one recipient; spectators receive no hand.
- PROTO=1 handshake so stale cached clients are told to refresh
  instead of joining with an old protocol.
- Reconnect with capped backoff; READY announced on every socket;
  identity-aware name fallback (an unknown opponent never shows
  your name).

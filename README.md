# Domino Rooms

**Egyptian classic domino by Farouk, standalone online rooms.** Arabic and English, phone and PC, no account and no install.

**Play:** https://domino.mohfarouk.workers.dev/

![Table gameplay](docs/screenshots/rooms-table.png)

## How a room works

1. Open the link, write your name, and leave the code empty to create a room, or enter a friend's six-digit code to join.
2. Share the code or the room link. Friends write a name and choose play or spectate.
3. Pick the mode and start. Rooms expire after two hours.

![Lobby and share](docs/screenshots/rooms-lobby.png)

## Modes

- Solo against the computer, three levels.
- 2 players: 7 tiles each plus boneyard.
- 3 players: 9 each, double blank sits out, no draw.
- 4 players teams: all 28 tiles dealt, partners opposite.
- Spectators watch without seeing hands. Short game option and synthesized sounds with mute.

## Rules in short

- The set has 28 tiles, blank to six. Every number appears in seven halves.
- Match either open end. Doubles sit crosswise. No match: draw where the mode allows, otherwise pass.
- Finish your tiles or block the table. The lightest hand wins the round and scores the opponents' remaining pips. First to 101 wins the match.
- Cafe rules: five or more doubles in the opening hand may claim a redeal before the first tile. Five of one suit plays normally. A tied block vote locks the table.
- Egyptian names: أبيض، يك، دو، سه، جهار، بيش، شيش, and doubles بلاطة، هبيك، دوبارة، دوسة، دورجي، دبش، دش.

![How to Play catalog](docs/screenshots/rooms-how-to-play.png)

## Table controls

- Manage: tap any two players to swap them. Every pairing is reachable and partners stay opposite. Names are shown on team cards.
- Team opener: either teammate may open the round. The first tile locks the opener.
- Restart is controller only, with confirmation, while waiting for players.
- Owner takeover: if the owner refreshes, there is an 18-second grace to return. If the owner leaves or does not return, an eligible guest takes over the table and play continues. A replaced owner returns as a viewer.
- Same-device badge: seats joining from one browser or device are marked in Manage. Refresh returns to the same seat.

![Manage team arrangement](docs/screenshots/rooms-manage-teams.png)

![Phone layout](docs/screenshots/rooms-phone.png)

## Run and deploy

Client is `public/index.html`. Server is a Cloudflare Worker with a Durable Object room relay in `src/`. Tests live in `test/`.

```sh
npm test
npx wrangler deploy
```

## Tech and privacy

Plain HTML, CSS, and JavaScript client. The room creator's browser runs the game engine; Cloudflare relays messages and holds a snapshot for takeover. Hands are routed only to their owner. Names are what players type for the room. No accounts, no tracking, no ads.

Free4Talk version: https://github.com/MohFarouk/domino

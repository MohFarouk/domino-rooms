# Contributing

Thanks for helping improve Domino Rooms.

## Before opening an issue

- Describe the mode, player count, device or browser, and exact
  steps.
- Say what happened and what you expected.
- Include a screenshot when the problem is visual.
- Do not post private room links/codes, passwords, verification
  codes, or personal information.

## Code changes

- The game client is generated: edit the build patches in
  `tools/build-client.mjs`, never hand-edit `public/index.html`.
- Preserve hand privacy: never broadcast opponents' hands or
  boneyard order; public state must stay hand-free.
- Preserve owner-authoritative validation for guest intents, and do
  not describe it as anti-cheat against a modified owner client.
- Keep the game free, non-commercial, and without tracking,
  accounts, or external login.
- Test responsive layouts and real two-device room behavior, not
  only simulations.
- Use a detailed commit message: what changed, why, how it was
  tested, and what remains unverified.

Creator and final maintainer: **Farouk**.

Domino Rooms is all rights reserved; see [LICENSE.md](LICENSE.md).
Opening an issue does not grant a license to reuse the project.

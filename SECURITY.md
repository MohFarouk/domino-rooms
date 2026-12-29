# Security policy

Please report security or privacy problems through a GitHub issue
without posting private room codes/links, personal information,
passwords, or verification codes.

Domino Rooms has no accounts, analytics, or tracking backend.
Cloudflare processes platform/connection data under its own
policies. Entered names and hashed reconnect tokens exist only for
a room's two-hour lifetime.

The room creator's browser holds the full match state by design
(the same model as the Free4Talk version); the server enforces
message permissions and routing, but this is not designed to
resist a modified or malicious owner client. Reports showing
guest/viewer hand exposure, forged guest moves, stale-session or
protocol-version acceptance, or room-code guessing weaknesses are
in scope and especially important. Owner-client inspection of
state it necessarily holds is a documented limitation, not by
itself a bypass.

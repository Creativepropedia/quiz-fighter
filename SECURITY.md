# Money Battle — Security

Current room release: V7.5.4 (Dual Room System + Anti-Abuse).

## Responsible disclosure

Contact the maintainer privately. Include the affected version and reproducible steps in a private test environment. Never share credentials, invitation codes, tokens or player information in public issues. Do not probe other players' rooms.

## Room admission

- Classroom (default): server-generated four-digit numeric code, including leading zeros, valid for two hours. The same code admits the second player or a spectator; exactly two player slots and up to eight spectators. An active code cannot be allocated to another room.
- Secure: separate cryptographically generated 24-character player and teacher invitations, valid for 12 hours.
- Classroom requests are limited to eight failed admissions per authenticated guest in five minutes. This does not prevent distributed guessing or identity rotation. Four digits are a convenience for supervised classroom use, not strong authentication. Anyone who obtains or guesses a live classroom code can watch or claim the vacant second player slot. Use secure mode for private public-facing play.
- Both modes use anonymous Supabase Auth, server-enforced membership and separate private Broadcast topics for P1, P2 and teachers. Teachers cannot publish on player topics; the game accepts only spectator hello/ask messages from their topic. A player identity is derived from the protected topic. The four-digit code is an admission alias, not a Realtime channel identifier.
- Rooms do not silently fall back to public Broadcast if authentication fails. The no-Supabase BroadcastChannel mode is only for explicit local development.
- Player slots remain reserved for the room lifetime. Create another room for a new opponent or if session identity is lost. Temporary network interruptions use existing recovery; reload or device switching does not guarantee restoration of an unfinished match. Expiration is checked on admission and authorization renewal; Realtime can cache permissions and is not an instant global kick.
- Guest and teacher roles do not establish real-world identity.
- Legacy public channels remain enabled during coordinated migration. Only disable public Realtime access after real-device acceptance and coordinated client updates.
- V7.5.1 client input/match hardening stays enabled. Match outcomes and correct answers are still client-controlled, not server-authoritative. GitHub Pages source and assets remain public.
- Never publish a service-role key, Auth JWT or private invitation. Only a public publishable key belongs in browser configuration.
- Anonymous sign-ins have project/IP rate limits. Test shared classroom Wi-Fi before a whole-class launch, monitor quotas and add CAPTCHA/rate controls if needed. Do not enable mandatory CAPTCHA before integrating the frontend.

## Anti-abuse

- Both secure and classroom admission endpoints enforce a shared budget of 30 admission calls per guest per minute and six creation attempts per guest per five minutes; the existing 20 room/hour creation allowance and eight failed classroom joins per five minutes remain. Calls across modes share the counters. No room-rate limits are enforced solely in the browser.
- A global 60 creation attempts/minute budget and 600 unexpired-room safety cap prevent unlimited room generation. These are application safeguards, not guaranteed concurrent-player capacity. A coordinated attacker could consume them and block legitimate new rooms until the window resets.
- An owner-only database switch can pause new room creation without blocking existing room admission or WebSocket gameplay. There is no public admin endpoint. A scheduled hourly cleanup removes expired rooms and windows after a 24-hour grace period, in bounded batches; no Auth accounts or active rooms are deleted.
- Room auth reuses the guest session in the same browser tab including refresh, and coalesces repeated concurrent sign-in requests. Separate tabs retain independent identities where browser storage allows. It does not bypass Auth's own IP limits.
- Optional Cloudflare Turnstile: use only the public site key in room-protection.js. Set the secret in Supabase Auth. Configure the managed widget, deploy the matching frontend, then enable server-side CAPTCHA. It is not enforced until the owner enables the dashboard setting; existing sessions do not obtain a new token simply to rejoin. Never put the secret in GitHub.
- Supabase Auth and Realtime limits still apply. Use the operator SQL status query and the dashboard Usage page to monitor actual usage. This is layered protection, not a guarantee against botnets or distributed denial of service. Keep legacy public channels until all clients have been verified; then disable public Realtime access.

## Updating

Apply the database migration before uploading the client, keep anonymous sign-ins enabled, update players and teachers together, and test a private practice room. Diagnostics: `window.__game.Security.audit()` and `window.__game.Room.audit()`. Diagnostics cannot grant room permissions.

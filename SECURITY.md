# Money Battle — Security

Current hardening release: V7.5.1.

## Reporting an issue

Please contact the project maintainer privately using the usual project contact channel. Include the affected version, a description of the issue, and steps to reproduce it in a private test environment. Do not post credentials or player information in public issues, or test against other players' live rooms.

## Security boundaries

- The application is a browser client on GitHub Pages. Client source, media and quiz data delivered to the browser are public.
- The online transport uses a Supabase publishable key. Never put a service-role key, secret API key, password or database credentials into the frontend or repository.
- V7.5.1 validates message shape, version, sender role, round, answer consistency, basic state ranges, and bounds duplicate/out-of-order processing. These checks reduce accidental and simple malformed-message interference. They are not authentication or an authoritative anti-cheat system.
- Local device progress and unlocks are not secure accounts. Public room names, client identity and teacher spectator mode are not access-control credentials. The V7.5.1 client cannot prevent a modified client from forging otherwise valid messages or reading downloaded quiz answers.
- Authoritative match results, private channels, authenticated membership and teacher permissions require a later backend security migration. No production Supabase policy or configuration is changed by this release.
- Do not publish personal information, payment credentials, or master secrets in this repository.

## Updating

Players and spectators should finish active matches before deploying a new network-protocol version, then reload the page together. Keep the last working release for rollback. The read-only Console status entry is `window.__game.Security.audit()`.

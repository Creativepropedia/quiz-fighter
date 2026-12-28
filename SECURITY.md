# Money Battle — Security

Current secure-room release: V7.5.2.

## Responsible disclosure

Contact the project maintainer privately through the usual project contact channel. Include the affected version, a description and reproducible steps in a private test environment. Never share credentials, invitations, tokens or player information in public issues. Do not probe other players' live rooms.

## Room security

- V7.5.2 uses Supabase anonymous Auth, unique session IDs, cryptographically generated separate player and teacher invitations, private Broadcast channels, and server-enforced room membership. The database allocates exactly two player slots and up to eight spectators. Invitations are valid for 12 hours; share privately. The room number displayed in the select screen is not an invitation.
- Room permissions are bound to the guest Auth identity; P1 and P2 are different protected send topics. Teachers can read the player topics and write only to the teacher topic (client accepts only spectator hello/ask messages there). A message's player identity is derived from the protected send topic, not a client-provided ID.
- No new room silently falls back to public Broadcast when authentication or authorization fails. The no-Supabase BroadcastChannel mode is an explicit local development configuration only.
- Room reservations are stable for the room's lifetime. If a player clears their session, changes device, or wants a different opponent, create a new room. Realtime caches policy authorization until reconnect/token refresh; expiration is enforced on admission, not an instantaneous global kick.
- The anonymous guest role does not establish a person's real-world identity. Anyone with a valid teacher invitation can watch; someone who gets the player invitation before P2 joins can claim the open slot.
- Legacy public channels remain allowed during the coordinated migration. After all participants use the newer version, the owner can disable public Realtime access in project settings. Public and private channels are separate; the new client never sends to the legacy public room.
- V7.5.1 input and match validation remains in effect. Match outcomes and correct answers are still client-controlled, not an authoritative anti-cheat backend. Client source and media remain public on GitHub Pages.
- No service-role key, Auth JWT, invite code or password belongs in the repository. The public configuration may contain only the publishable key.
- Anonymous sign-ins are subject to the project's rate limits; monitor Auth users and Realtime usage. CAPTCHA/Turnstile is a recommended next step for abuse protection, requiring frontend integration before enabling enforcement.

## Updating

Enable anonymous sign-ins in Supabase, update all players and teachers together, and run a private practice room first. The browser checks are `window.__game.Security.audit()` and `window.__game.Room.audit()`. These are observational, not a means to grant roles. Do not publish screenshots containing active invitations or tokens.

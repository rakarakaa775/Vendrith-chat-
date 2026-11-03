# Vendrith Identity Handoff Contract

**Status:** Design contract only. No production identity linking or cross-project authentication is enabled.

## Canonical identity

- Supabase Auth auth.users.id (the verified JWT sub) is the canonical immutable player identity for Vendrith Chat.
- session_id identifies one authenticated session, not a player.
- Email address, username, display name, avatar, and user-editable user_metadata are not authorization identifiers.
- public.chat_profiles is a Chat-owned presentation/discovery profile keyed by the canonical Auth UUID. Profile fields must never grant permissions.

## Token validation and authorization

- A future World of Vendrith service must validate a Chat-issued Supabase access token using Supabase's supported JWT/JWKS verification flow, issuer, audience, expiry, and signature checks.
- It must derive the player UUID only from the verified JWT sub; never trust a client-supplied user ID, decoded-but-unverified JWT, email, username, or user_metadata.
- Each application remains responsible for its own resource authorization. A valid Chat token does not grant access to World editor, game runtime, inventory, or ownership data.
- Never put a Supabase service-role/secret key in browser code, mobile bundles, public environment variables, or a client-controlled request.
- For sensitive operations requiring immediate session revocation, check the verified JWT session_id against live Auth session state; revoked access JWTs may otherwise remain valid until exp.

## Account linking policy

1. Do not automatically merge accounts by matching email addresses.
2. Linking requires a separately designed, explicit user-consent flow proving control of both existing identities.
3. Store a server-controlled mapping between immutable Auth UUIDs only after both identities are freshly authenticated.
4. Define unlinking, account recovery, deletion, shared data ownership, and collision handling before enabling links.
5. Do not copy Chat profile fields into World identity or infer World permissions from Chat roles.

## Current deployment boundary

- Vendrith Chat currently uses the Non-Production Supabase project npvlokuszipgwrdipeoi.
- This project may contain Non-Production World of Vendrith/editor/runtime data. Chat account deletion must continue to block if it detects protected World data.
- The Production World of Vendrith database, Auth users, secrets, and deployment are out of scope.
- No production integration, shared login, account merge, database migration, or cross-project data access is authorized by this document.
- A future integration requires a separate approved architecture, threat model, migration plan, and explicit deployment authorization.

## Ownership boundaries

| Concern | Current owner |
| --- | --- |
| Authentication, password, sessions, verified subject | Supabase Auth |
| Chat username, display name, discoverability, Chat privacy | Vendrith Chat profile domain |
| Chat messages, friendships, groups, moderation | Vendrith Chat |
| World player progression, maps, inventory, runtime permissions | World of Vendrith |
| Cross-application identity mapping | Not implemented; requires separate approval |

## Contract versioning

Any future change to the canonical subject, token issuer/audience, linking policy, or ownership boundaries must update this document and be reviewed before implementation. This contract does not imply that cross-application token acceptance is enabled.

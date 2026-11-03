# Chat Persistence Contract — Implemented

**Status:** Implemented in the approved Non-Production project; migration history and repository source reconciled. Final authorization acceptance is deferred to Phase 9.
**Date:** 2026-11-01
**Scope:** Record the approved server-backed persistence contract and its implementation in the isolated Non-Production project. The original proposal and decision history are retained below.

## 1. Purpose and boundary

The current Chat Engine is a local-only vertical slice. This document proposes the minimum contract needed to persist direct messages safely without changing World of Vendrith identity ownership or touching production resources.

The project owner approved this contract as the basis for non-production implementation on 2026-11-01. This approval excludes the production project, production Auth settings, production schema, and production data. A specific database migration still requires code review and verification before it is applied to non-production.

## 2. Local adapter limitations

The existing `vendrith-chat:local:v1` adapter is suitable for UI development and deterministic single-browser tests, but not for real player communication:

- Data exists only in one browser profile/device and can be cleared by the browser or user.
- localStorage is readable and editable by same-origin JavaScript and is not encrypted or a trusted identity boundary.
- Read-modify-write is not transactional across tabs; simultaneous tabs can race and lose updates.
- There is no server authorization, conversation membership check, remote delivery, cross-device history, or reliable multi-user ordering.
- Browser quota, private browsing policies, storage eviction, and device loss can prevent persistence.
- Client timestamps and client-generated sender fields are not authoritative.

The adapter must remain clearly labelled local preview and must never silently masquerade as a remote store.

## 3. Identity contract

- Canonical player identity remains the verified Supabase Auth UUID (`auth.uid()` / JWT `sub`) owned by World of Vendrith.
- Vendrith Chat must not create a second player identity system.
- The server derives `sender_id` from a verified request-scoped session. It must ignore or reject any client-supplied sender identity.
- Email, username, display name, and editable user metadata are not authorization identifiers.
- A conversation ID supplied by a client is only a resource locator; membership must be checked on every operation.

## 4. Send operation contract (implemented)

The authenticated server operation accepts only:

```ts
type SendMessageRequest = {
  conversationId: string;
  clientMessageId: string; // UUID generated once per logical send; reused on retry
  body: string;
};
```

Validation:

- Require a valid UUID idempotency key and a valid conversation identifier.
- Trim body; reject empty content and content longer than 4,000 characters.
- Derive the sender from verified claims; do not accept sender ID, sender name, `mine`, status, or authoritative timestamp from the client.
- Check active membership before returning history or accepting a send.
- Apply rate limits and bounded request sizes before database work.

Successful response returns the canonical persisted message, including server-generated `id`, `sender_id`, `created_at`, and the echoed `client_message_id`. Only after the server confirms commit may the UI represent the message as persisted remotely. Realtime delivery, if later enabled, occurs after commit and is not the persistence source of truth.

## 5. Idempotency and transaction behavior

Proposed database uniqueness:

`UNIQUE (conversation_id, sender_id, client_message_id)`

- The insert and idempotency lookup must be race-safe under concurrent retries.
- A retry with the same key and same normalized payload returns the original persisted message, not a second row.
- Reusing the same key with a different payload returns a conflict and must not mutate the original message.
- A client retry must reuse the original `clientMessageId`; a new logical message receives a new key.
- The UI distinguishes pending, remotely persisted, and failed states. A failed request is not shown as delivered.

## 6. Ordering and pagination

- Server-generated `created_at` and a unique immutable message ID define a deterministic order.
- Query order and cursor use the composite tuple `(created_at, id)`; do not paginate by timestamp alone.
- Cursor values are opaque to the UI where practical and validated by the server.
- The API returns bounded pages and an explicit continuation cursor.
- Realtime events are reconciled with paginated persisted history to recover missed events and deduplicate repeated events.

## 7. Authorization and data model constraints

The schema proposal in `docs/ARCHITECTURE.md` remains provisional. Before any migration:

- Every exposed table has RLS enabled and least-privilege grants.
- Message reads require active conversation membership.
- Message inserts require active membership and `sender_id = auth.uid()`.
- Clients cannot create arbitrary membership rows, change sender identity, or elevate roles.
- Membership policies must avoid recursive RLS dependencies and be tested with multiple isolated users.
- Any privileged function or server-only write path receives a separate security review.
- Cross-user, non-member, removed-member, anonymous, and impersonation-denial tests are release blockers.

## 8. Adapter interface

UI/domain code remains independent of storage implementation. The repository contract exposes operations equivalent to:

```ts
interface ChatMessageStore {
  listMessages(input: { conversationId: string; before?: string; limit?: number }): Promise<MessagePage>;
  sendMessage(input: SendMessageRequest): Promise<CanonicalMessage>;
}
```

The current local adapter can implement a compatible development-only interface, but the application must select the adapter explicitly by environment. Production must fail closed when server configuration is missing; never fall back to local storage while presenting the session as authenticated or messages as shared.

## 9. Migration and rollout gates

1. Review and approve this contract.
2. Separately authorize work in the named non-production Supabase project only.
3. Verify exact Auth project identity and environment variables before any connection.
4. Review schema, indexes, uniqueness, RLS, grants, and rollback plan before migration creation/application.
5. Implement the server adapter and request-scoped identity verification.
6. Test with at least two isolated non-production users, including denial cases and concurrent duplicate sends.
7. Verify history recovery and realtime only after persisted authorization is correct.
8. Production integration requires a separate explicit approval and release plan.

## 10. Decisions requested

- Approve or revise the proposed request/response and idempotency semantics.
- Confirm the 4,000-character message limit for remote chat.
- Confirm direct-message membership is the only server-persistence scope for the first iteration; groups/friends remain out of scope.
- Confirm that the first backend implementation may target only the isolated Vendrith Non-Production E2E project, with no production connection or writes.


## Non-production schema implementation record — 2026-11-01

The first direct-message schema migration was reviewed and applied only to `Vendrith Non-Production E2E` (`npvlokuszipgwrdipeoi`). Remote migration version: `20261101122649`, name: `chat_messaging_core_v1`. The production project was not contacted.

Objects created, all owned by Vendrith Chat:

- `public.chat_conversations` — direct conversation pair key, creator, server timestamp.
- `public.chat_members` — membership rows keyed by conversation and canonical Auth UUID.
- `public.chat_messages` — server timestamp, verified sender UUID, UUID idempotency key, 4,000-character bounded body.
- `chat_private` — non-exposed implementation helpers with fixed empty `search_path`.
- `public.chat_create_direct_conversation` and `public.chat_send_message` — exposed `SECURITY INVOKER` RPC wrappers; privileged implementation functions remain in the non-exposed schema.

Security properties verified after migration:

- RLS is enabled on all three Chat tables, with member-only SELECT policies.
- Authenticated users have column-scoped SELECT only; no direct table INSERT privilege. Message and membership writes occur through validated RPCs.
- `anon` has no Chat table read privilege, no private schema usage, and no RPC execution privilege.
- Authenticated role can execute the two public RPC wrappers; anonymous role cannot.
- Private `SECURITY DEFINER` functions use `search_path = ''`; public RPC wrappers are `SECURITY INVOKER`.
- Anonymous HTTP checks returned 401 for both Chat table reads and `chat_send_message` RPC execution.
- Supabase security advisors reported no new Chat-related findings. Existing WOV/E2E baseline findings remain unchanged and were not modified.

**Not yet verified:** an authenticated test player's direct-conversation creation, cross-member read isolation, send idempotency under retries, and second-player message delivery. These require dedicated non-production test accounts and live authenticated browser/API testing. No realtime publication was enabled.


## Implementation addendum — 2026-11-03

The approved Non-Production direct-message contract has since been implemented and extended. The isolated project now contains:
- Direct conversations, memberships, messages, idempotency, and message rate limiting.
- Message realtime publication and client subscription/history reconciliation.
- Chat profiles, discoverability, friend requests, friendships, directional blocks, and presence privacy/heartbeat.
- Group conversations, member roles, member management, group reports, and moderation event records.
- Authenticated RPCs for profile, social graph, presence, group, and moderation operations.

The application now has an authenticated Community route for player discovery, friend lifecycle, block/unblock, profile/privacy settings, group creation/member management, and group report review. The main chat renders direct and group conversations using the conversation profile RPC.

A narrowly scoped `chat_get_my_profile` RPC was added on 2026-11-03 so the authenticated user can load only their own profile without granting direct table SELECT privileges. Its migration is tracked as `supabase/migrations/20261103065811_chat_get_my_profile_rpc_v1.sql`.

**Historical reconciliation item — resolved 2026-11-04:** the previously missing social/group migration definitions have been reconstructed and committed. All 37 Chat migration history entries now have matching tracked SQL files. A clean-environment rebuild rehearsal remains deferred to Phase 9; do not reapply existing migrations to the current Non-Production database.

Final tests and QA remain intentionally deferred under the implementation-first execution policy. No production project was modified.


## Phase 4 reconciliation addendum — 2026-11-04

The current Non-Production schema and repository migration sources were reconciled. All 37 Chat migration history entries match tracked SQL files. The deployed schema has 16 Chat tables with RLS enabled on all 16, 78 constraints, and 39 indexes. The project-level catalog review found no anonymous direct Chat table grants and no anonymous/PUBLIC Chat function execution grants. See the Phase 4 backend/database audit in ../audits/PHASE-4-BACKEND-DATABASE-2026-11-04.md.

This is an implementation/source-reconciliation record, not a claim that cross-user denial, clean rebuild, or end-to-end acceptance tests have passed. Those remain deferred to Phase 9. Production remains out of scope.

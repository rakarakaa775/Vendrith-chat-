# Vendrith Chat — Implementation Roadmap

**Last reviewed:** 2026-11-04
**Active branch:** feat/pinned-messages
**Execution mode:** Implementation-first. All test execution, QA runs, manual acceptance checks, and verification gates are deferred until every planned implementation phase is complete.
**Environment boundary:** Vendrith Non-Production E2E only (npvlokuszipgwrdipeoi). No production World of Vendrith Auth, schema, data, storage, or settings changes.

## Working rules

- Implement in dependency order. Do not run unit, E2E, browser, manual, QA, or release tests during this implementation pass.
- Keep existing test files and CI definitions; testing is postponed, not removed from the final release process.
- Do not mark features verified or production-ready merely because code exists.
- Preserve existing work and data. Do not delete user data, reset databases, overwrite unrelated files, or switch branches automatically.
- Keep Chat isolated from World of Vendrith game-domain data. Canonical player identity remains the trusted Supabase Auth UUID.
- Apply migrations only to the approved Non-Production E2E project. Never apply them to production.
- No paid infrastructure, external providers, voice/video, AI chat, or game-world mutation without separate approval.

## Current implementation snapshot

### Implemented in repository / recorded as applied in Non-Production
- Responsive Next.js App Router / React / TypeScript application shell and mobile navigation.
- Email/password Auth screens, Supabase SSR clients, middleware session handling, PKCE callback, password reset routes, and protected main route.
- Chat-owned direct conversation, membership, and message tables with RLS, constrained read grants, and RPC-only writes.
- Direct conversation creation and idempotent message-send RPCs.
- Non-Production rate limiting for conversation creation and message sending.
- Realtime publication migration for chat messages and client subscription/recovery logic.
- Local preview remains available without backend configuration; authenticated main route uses the server-backed chat component.

### Remaining product capabilities
- Private media/file attachments, storage authorization, quotas, and abuse controls.
- Account/session settings and device/session management.
- Group invitation/join flow, avatar upload, and deletion policy.
- Friend-request preference controls and app-wide presence/reconnect improvements.
- Notification deep links and external push evaluation.
- Pinned messages, accessibility/localization, retention/export, observability, and production integration package.

## Phase 1 — Foundation
**Status:** Existing foundation retained.
- [x] Separate repository and chat-domain ownership boundary.
- [x] Next.js App Router, React, TypeScript, lockfile, responsive application shell.
- [x] English as primary application language.
- [x] Mobile conversation list/detail navigation and preview mode.
- [x] Environment placeholders and CI workflow.

## Phase 2 — Chat Engine
**Status:** Implementation complete; final feature verification remains deferred to Phase 9.
- [x] Local versioned Chat Engine adapter and message validation/idempotency behavior.
- [x] Supabase-backed direct-message UI on authenticated main route.
- [x] Conversation creation and message-send RPC integration.
- [x] Server-backed conversation discovery, member/profile lookup, unread counts, and bounded recent-history retrieval behind the repository.
- [x] Cursor-based 50-message history pagination behind the repository.
- [x] Realtime message subscriptions across visible conversations, duplicate-safe reconciliation, status handling, and idempotent channel cleanup behind the repository.
- [x] Message commands: send/reply, edit, soft-delete, and retry with the same idempotency key.
- [x] Conversation lifecycle: mark read, unread counts, per-member archive/restore, and direct-conversation reopen through the authenticated server contract.
- [x] Message reactions and pinned-message operations exposed through the remote repository.
- [x] Local preview and authenticated remote mode separated behind a stable repository contract; local mode remains explicitly local and does not pretend to persist remotely.
- [ ] Final behavior/security acceptance is deferred to Phase 9; no feature tests or QA were run in this implementation pass.

## Phase 3 — Authentication & Identity
**Status:** Implementation complete in Non-Production; final security and multi-account acceptance deferred to Phase 9.
- [x] Supabase Auth email/password registration and sign-in UI; sign-up, reset, and password-change forms require at least 12 characters.
- [x] SSR clients, middleware, protected route, callback, sign-out, and password reset routes.
- [x] Verified Auth UUID / JWT subject as canonical player identity; user-editable metadata is not used for authorization.
- [x] Account settings UI, password change, current-session details, and sign-out-other-sessions.
- [x] Authenticated session inventory RPC returns only the current user's non-secret session metadata; no tokens or IP addresses are exposed.
- [x] Chat-owned display profile editor with server-side profile upsert and presence privacy controls; editable profile fields are presentation-only.
- [x] Documented identity handoff contract for eventual World of Vendrith integration; no production connection or account linking is enabled.
- [ ] Final auth/session security and multi-account acceptance is deferred to Phase 9.

## Phase 4 — Backend & Database
**Status:** Backend/database implementation and migration-source reconciliation are complete in Non-Production. Cross-user authorization acceptance and clean-environment rebuild rehearsal remain deferred to Phase 9.
- [x] Chat-owned direct conversation, member, and message schema.
- [x] RLS and least-privilege grants for direct-message reads and RPC writes.
- [x] Server-derived sender identity, bounded message body, and idempotency key.
- [x] Non-Production rate-limit ledger and enforcement.
- [x] Social graph, profile, presence, group, report, and moderation database objects/RPCs are present in Non-Production; their migration files still need reconciliation into Git.
- [x] Chat-owned player profile table and presentation/privacy preferences.
- [x] Friend relationship/request schema and state-transition RPCs.
- [x] Block relationship schema and block/unblock RPCs.
- [x] Group conversation, membership, role, reporting, and moderation schema/RPCs; invitation/join-link flow remains open.
- [x] Notification preference and in-app notification persistence.
- [x] Private attachment metadata, private Storage bucket, membership-scoped object reads, pending-upload authorization, quotas, and attachment RPC hardening implemented in Non-Production.
- [x] Reconcile all 37 Chat migration versions/names in the Non-Production migration history with 37 tracked SQL migration files in this repository.
- [x] Audit the deployed Chat schema: 16/16 Chat tables have RLS enabled; 78 constraints and 39 indexes are present; anonymous direct table grants and anonymous/PUBLIC Chat RPC execution grants are absent.
- [ ] Rehearse a clean-environment schema reconstruction without resetting or modifying the current Non-Production project.
- [ ] Cross-user, non-member, anonymous, and removed-member denial tests remain deferred to Phase 9.

## Phase 5 — Realtime
**Status:** Core realtime synchronization implementation is complete in Non-Production; acceptance and multi-account reconnect behavior remain deferred to Phase 9.
- [x] Realtime publication for persisted chat messages and private user-scoped notifications.
- [x] Subscribe to all visible conversations; reconcile inserts, edits, and soft-deletes from persisted history.
- [x] Refresh persisted history after channel subscription and browser resume; clean up subscriptions idempotently.
- [x] Realtime latest-message previews and unread badge updates across all visible conversations.
- [x] Friend request created/accepted/declined and friendship removal events delivered through recipient-scoped notification rows.
- [x] Group member addition/removal and role-change events delivered through recipient-scoped notification rows.
- [x] Friend-only presence privacy retained through authenticated RPC; heartbeat expires after 90 seconds and the community refreshes status every 45 seconds. This is approximate heartbeat presence, not a global Realtime Presence channel.
- [x] Shared browser online/visibility recovery helper; Supabase channel lifecycle reports connection errors and automatically rejoins, followed by persisted-state reconciliation.
- [ ] Phase 9: multi-account event delivery, missed-event recovery, privacy, and disconnect/reconnect acceptance.

## Phase 6 — Social & Community
**Status:** Social graph, privacy controls, consent-based group invitations, private profile/group avatars, moderation, ownership transfer, and group lifecycle/deletion policy are implemented. Multi-account acceptance and privacy verification remain deferred to Phase 9.
- [x] Player discovery/search through rate-limited RPC using public username/display name and request-acceptance state only; email addresses are not exposed.
- [x] Friend request creation, incoming/outgoing lists, accept, reject, cancel, and recipient-controlled incoming request permission.
- [x] Friend list, remove friend, and relationship state synchronization.
- [x] Block/unblock controls integrated with server-side relationship rules for discovery, requests, and new direct-message initiation.
- [x] Discoverability, incoming friend-request permission, and presence privacy controls (online / last seen).
- [x] Group creation with friend selection, leave, member removal, and consent-based invitation/join/decline/cancel flow. Legacy direct-add RPC is disabled; a player joins only after accepting a pending invitation.
- [x] Group role management controls for owner/admin/moderator/member, backed by server-side RPC permissions.
- [x] Admin/moderator management controls and owner-initiated ownership transfer; [x] role-restricted audit-history presentation.
- [x] Group rename/description, owner transfer, owner-controlled close, and private group avatar upload/removal. Profile avatars are private and visible to self/accepted friends; group avatars are visible only to current group members.
- [x] Backend group report workflow and append-only moderation event table.
- [x] Community moderation report submission, report review, dismiss/member-removal controls, and role-restricted audit-history presentation.
- [x] Group invitation lifecycle: pending invitations are cancelled when a group closes, the inviter leaves/is removed, or the inviter/invitee friendship ends. Acceptance revalidates membership, friendship, block state, group status, and capacity.
- [x] Avatar upload restrictions: private bucket, JPG/PNG/WebP only, 5 MiB maximum, random object names, owner/friend or group-member read access, and explicit owner/admin deletion.
- [x] Deletion policy: groups are soft-closed rather than hard-deleted, preserving shared message history and moderation evidence. Profile/group avatar objects can be explicitly removed by their authorized owner/admin.

## Phase 7 — Media & Advanced Features
**Status:** Private media/storage, notifications, reactions, replies, message edit/delete, pinned messages, accessibility foundations, and English/Indonesian localization foundations are implemented. Push delivery was evaluated and deliberately deferred pending product consent and PWA prerequisites. Final verification is deferred to Phase 9.
- [x] Private image/file upload and download in the authenticated conversation view.
- [x] MIME allow-list, 10 MB per-file limit, generated storage paths, 100 MB account quota, and 25 MB daily upload quota enforced before upload.
- [x] Private Storage reads restricted by RLS to members of the owning conversation; uploads require a short-lived pending metadata authorization.
- [x] Private in-app notification persistence, inbox, read/unread state, and per-category preferences for messages/friends/groups/moderation; event triggers cover incoming messages, friend requests, group additions, and moderator report alerts.
- [x] Notification read/unread state, inbox controls, and realtime inbox refresh; [x] message/group and friend-request notification deep links.
- [x] Evaluated direct standards-based Web Push versus Firebase Cloud Messaging: no external push provider or SDK is installed; direct Web Push/VAPID is preferred for a later opt-in implementation, but is deferred until a service worker/PWA shell, explicit user consent, endpoint protection, and lifecycle controls exist. No provider fee or paid plan was approved.
- [x] Persisted message reactions, same-conversation reply context, author-only 15-minute edit/soft-delete, and pinned messages (maximum 10 per conversation).
- [x] Accessibility foundations: skip-to-content link, focus-visible indicators, reduced-motion support, semantic landmarks, accessible status/error announcements, message log semantics, and explicit file-input labels.
- [x] Localization foundations: persistent English/Indonesian language selector, document language synchronization, shared translation dictionary, and translated primary navigation/chat/notification/account controls.

## Phase 8 — Security, Operations & Production Preparation
**Status:** Personal-data export is deployed to the isolated Non-Production project with JWT verification; its source/UI, Chat foreign-key index migration, local 12-character password configuration, operational runbooks, and deployment/environment separation are committed. Hosted Auth password policy, automated encrypted backups, and active monitoring/alerts still require dashboard/plan access. Large-group verification and clean rebuild rehearsal remain Phase 9 gates. Production remains untouched.
- [x] Consolidated authorization model and least-privilege database grants documented; Phase 9 authorization acceptance remains.
- [x] Message/friend/group rate limits, reporting, and moderation workflows; [x] audit-event retention and abuse-monitoring policy documented; automated purge remains disabled pending legal approval.
- [x] Data retention, account deletion policy/workflow, personal export source/UI, backup/restore, and recovery procedures documented; export deployed to Non-Production with JWT verification; export privacy acceptance remains Phase 9.
- [x] Safe logging contract, observability signals, and incident-response runbook documented; external alert activation remains pending.
- [ ] Hosted Non-Production Auth still needs the 12-character minimum configured (the available Supabase connector/CLI session does not expose an Auth config write credential); local Supabase config and application forms require 12 characters and current-password confirmation. Leaked-password protection requires Pro or above; no paid upgrade is authorized.
- [x] Cursor-based 50-message history pagination; [x] added 12 indexes for previously unindexed Chat foreign keys; [ ] large-group pagination and workload-based performance acceptance remain for Phase 9.
- [x] Deployment configuration and environment separation documentation.
- [x] Production identity integration plan documented; actual integration requires separate explicit approval after Phase 9.

## Repository/database migration reconciliation

- [x] Reconstruct and commit the nine already-applied Non-Production migrations missing from the repository: `20261103032402`, `20261103032544`, `20261103034300`, `20261103035600`, `20261103040851`, `20261103045533`, `20261103045720`, `20261103051345`, and `20261103051548`.
- [x] Restore the missing migration definitions and preserve their recorded database versions; no historical migration was reapplied to the existing Non-Production database.
- [ ] Rehearse clean-environment schema reconstruction separately before declaring reproducibility complete.

## Final deferred verification phase

Only after Phases 1–8 implementation work is complete:
- Run unit, integration, E2E, browser, and manual tests.
- Verify authorization with multiple isolated Non-Production identities, including denial cases.
- Verify migrations, RLS, grants, rate limits, realtime recovery, social transitions, group permissions, media privacy, and notifications.
- Resolve release-blocking defects and record evidence.
- Obtain separate explicit approval before any production integration or production database change.

## Non-negotiable boundaries

- The Chat repository remains separate during development and integrates through documented contracts.
- Chat may eventually share canonical Supabase identity authority, but must not create a second player identity system.
- No production Auth settings, SQL, migrations, RLS changes, storage buckets, or data writes without separate explicit approval.
- No changes to World of Vendrith game data or its sign-up flow as part of Chat work.
- Never claim end-to-end functionality based only on implementation code or a successful build.


### Chat Engine repository boundary — 2026-11-04
- [x] Added a shared domain repository contract for local preview and authenticated Supabase modes.
- [x] Added local and Supabase adapters for message sending/loading and remote conversation discovery, profile/member lookup, recent/older history, unread counts, direct-conversation creation, read receipts, archive/restore, edit/delete, reactions, pins, and realtime message subscription lifecycle.
- [x] Authenticated main chat now uses the repository for conversation loading, message history, message commands, read/archive state, reactions, pins, and realtime message lifecycle. Database RLS and authenticated RPCs remain the authorization boundary.
- [x] Realtime adapter owns channel registration, status callbacks, and idempotent unsubscribe/cleanup; persisted history remains the source of truth.
- [ ] Final unit, integration, E2E, browser, manual, and QA verification remains deferred to Phase 9 by the implementation-first policy.

### Implementation update — 2026-11-03
- [x] Added per-membership `last_read_at` state and authenticated RPCs `chat_mark_conversation_read` / `chat_list_unread_counts` in Non-Production.
- [x] Chat client now records a read receipt when a conversation becomes active and displays server-calculated unread counts in the conversation list.
- [x] Conversation pagination, archive/restore lifecycle, group closure, notification persistence, and realtime conversation-list updates have implementation code; final acceptance remains deferred.
- [ ] No tests or QA were run as requested; this is implementation progress, not a verification claim.

- [x] Added per-member archive state so archiving hides a conversation only for the current player; other members retain their conversation and history.

- [x] Added authenticated `/notifications` inbox, mark-read/mark-all-read actions, and per-category preference controls.
- [x] Database triggers create private inbox notifications for incoming messages and new friend requests; archived conversations suppress new-message notifications for that member.
- [x] Added group membership/moderation event triggers and realtime inbox updates; external push remains deferred pending provider/privacy/cost approval.

- [x] Added cursor-based loading of older messages in 50-message pages while retaining the latest-message window.

- [x] Added per-message reactions with server-side membership authorization and a fixed emoji allow-list.

- [x] Added owner/admin group name and description editing, plus explicit owner transfer (the former owner becomes admin).

- [x] Added group-added notifications for invited members and moderation-report alerts for group owners/admins/moderators.

- [x] Added a private Realtime subscription filtered to the authenticated user’s notification rows.

- [x] Expanded realtime subscriptions from only the active thread to all visible conversations, with duplicate-safe unread increments.

- [x] Added server-authorized replies restricted to parent messages in the same conversation, plus quoted context in the thread.

- [x] Added owner-only group closure; closed groups retain member read access and reject new message writes at the server RPC boundary.

- [x] Added persisted reaction records and same-conversation reply references with authenticated RPC entry points.

- [x] Added a moderator-only/owner/admin audit-history RPC and group Community display for moderation actions.

- [x] Added a separate archived conversation view and per-user restore action; reopening a direct conversation automatically restores it for the initiating player.

- [x] Added server-enforced 15-minute author-only edit and soft-delete operations; deletion retains a placeholder and preserves the conversation timeline.

- [x] Reconciled the filenames of all newly added migrations against the exact versions recorded by the Non-Production database; no existing migration was reapplied. Nine earlier social/group migration source files remain absent and are explicitly tracked above.

- [x] Hardened moderation notifications so the reporter’s identity is not exposed to group moderators through notification actor metadata.

- [x] Added `/settings/account` with password update, current session expiry display, and sign-out-other-sessions action.

- [x] Restored the original 30/minute and 500/hour message-send rate limits after adding group-close enforcement; idempotent retries return the original message without consuming another send quota.


### Implementation update — 2026-11-03 (Pinned Messages)
- [x] Added chat_message_pins with conversation-scoped uniqueness, member-only read policy, and cascade cleanup when a message or conversation is deleted.
- [x] Added authenticated pin/unpin RPCs with membership checks, deleted-message rejection, closed-conversation write protection, and a 10-pin-per-conversation cap.
- [x] Added the shared pinned-message panel and per-message Pin/Unpin controls to the authenticated conversation UI.
- [ ] Apply the migration to the approved Non-Production E2E database and verify cross-member visibility and non-member denial during the deferred verification phase.
- [ ] No tests, QA, or manual acceptance checks were run as requested; this is implementation progress, not a verification claim.


### Phase 8 implementation update — 2026-11-03
- [x] Restored the nine previously applied social/group migrations to `supabase/migrations/` using the exact versions recorded by the Non-Production database.
- [x] Hardened attachment RPCs: privileged implementation now lives in `chat_private`; public RPCs are `SECURITY INVOKER`; anonymous Auth identities are rejected; execute grants remain authenticated-only.
- [x] Data lifecycle, personal-data export design, account-deletion safety design, and backup/restore runbook documented.
- [x] Remaining Phase 8 implementation delivered in the 2026-11-04 closeout below: personal export deployed to Non-Production, Chat FK index migration applied, incident/operations and deployment separation runbooks completed. Hosted Auth password setting, automated encrypted backups, and alert activation remain environment/plan owner actions.
- Verification was limited to migration-history, function-security/grant, RLS/policy metadata, and repository checks. No feature tests or QA were run.


### Data lifecycle and recovery update — 2026-11-03
- [x] Added `docs/DATA-LIFECYCLE.md` with Chat data inventory, proposed retention schedule, export scope, and a staged account-deletion design.
- [x] Added `docs/operations/BACKUP-RESTORE-RUNBOOK.md` for the Free-plan Non-Production project's manual database and separate Storage backup/restore process.
- [x] Product decision approved: retain authored messages in shared conversations and render the author as “Deleted account”; keep only an internal tombstone identity and remove public profile exposure.
- [x] Implemented Non-Production deletion workflow: recent reauthentication, confirmation, durable job state, group-owner guard, cross-app data guard, Storage API cleanup, pseudonymous message retention, Chat membership cleanup, and Auth deletion.
- [ ] Exercise the workflow using a disposable Non-Production account with no World of Vendrith data; implement a formal legal-hold process and personal-data export before any Production rollout.
- [x] A manual, authenticated account-deletion Edge Function is deployed to Non-Production; no automatic retention job or backup schedule was enabled. No data was deleted or restored.


### Account-deletion policy decision — 2026-11-03
- [x] Approved Option A: preserve messages in other members’ conversation history and replace the author presentation with “Deleted account”.
- [ ] Implement the tombstone/profile contract and server-side deletion orchestration. This approval is a product-policy decision only; no account has been deleted and no deletion endpoint is enabled.


### Account-deletion implementation — 2026-11-03
- [x] Applied migrations for deleted-account tombstones, private deletion-job tracking, and preservation of shared messages/conversations/moderation evidence.
- [x] Deployed `delete-chat-account` Edge Function (JWT verification enabled) and added the account settings confirmation flow.
- [x] Deletion blocks if the user owns a group or any known World of Vendrith/editor/runtime user or owner rows, preventing cross-app data loss.
- [ ] Disposable-account end-to-end verification and formal legal-hold/export workflows remain outstanding. No user account has been deleted.


### Phase 4 implementation closeout — 2026-11-04

- [x] Reconciled the complete Chat migration source: 37 tracked SQL migrations match the 37 Chat migration-history entries recorded in the approved Non-Production project.
- [x] Confirmed the deployed Chat-owned schema contains 16 tables and RLS is enabled on every one. Eleven explicit SELECT policies define member/participant/self-scoped reads; tables without a policy remain deny-by-default and are accessed through the intended RPC/server paths.
- [x] Catalog review recorded 78 Chat constraints and 39 indexes, including direct-conversation uniqueness, membership keys, message idempotency, and stable history pagination indexes.
- [x] Confirmed no anonymous direct table grants and no anonymous or PUBLIC execute ACLs on Chat functions. Public RPC entry points are invoker functions; privileged helpers are in the non-exposed chat_private schema. The narrowly scoped session inventory function is the reviewed public-schema SECURITY DEFINER exception, uses an empty search_path, and filters rows by auth.uid().
- [x] Confirmed vendrith-chat-attachments is private, has a 10 MiB object limit and explicit MIME allow-list; Storage SELECT requires ready metadata and current conversation membership, while upload requires a recent pending metadata row owned by the uploader.
- [x] Recorded the implementation audit in audits/PHASE-4-BACKEND-DATABASE-2026-11-04.md.
- [ ] Clean-environment rebuild rehearsal and authorization-denial acceptance remain deferred to Phase 9. No tests, E2E, manual QA, or feature acceptance checks were run in this phase.


### Phase 5 implementation update — 2026-11-04
- [x] Added recipient-scoped notification triggers for friend request responses, friendship removal, group role changes, and group member removal in Non-Production migration `20261103183150_phase5_realtime_social_events`.
- [x] Community subscribes to the authenticated user's notification stream and refreshes friend/request/group state on incoming events.
- [x] Message subscriptions now reconcile UPDATE events (edit/soft-delete) as well as INSERT events; persisted messages remain authoritative.
- [x] Added shared browser online/visibility recovery lifecycle for chat, community, and notification inbox; presence heartbeat is refreshed after resume and every 45 seconds.
- [ ] Realtime Presence channels are intentionally not enabled: the current friend-scoped RPC/heartbeat design preserves the existing privacy boundary without opening channel-level presence authorization. Presence freshness remains approximate (90-second expiry).
- [ ] No feature tests, E2E, browser, or manual QA were run; final acceptance remains Phase 9.


### Phase 6 implementation update — 2026-11-04
- [x] Migration 20261103184107_phase6_group_invites_and_avatars applied to the isolated Non-Production project and recorded in migration history.
- [x] Added private chat_group_invitations storage with no direct table grants; all access is through participant-scoped authenticated RPCs.
- [x] Group invitations require a current group role of owner/admin/moderator and an accepted friendship with the invitee. Accept rechecks group state, inviter membership, friendship, block relationships, and the 100-member cap.
- [x] Invitations notify the invitee and inviter; pending invitations are cancelled on group close, inviter exit/removal, or friendship deletion. The old direct-add RPC is disabled so new members must accept.
- [x] Added private vendrith-chat-avatars bucket (5 MiB; JPG/PNG/WebP), self/friend profile access, group-member access, owner/admin group upload/removal, profile upload/removal, and signed-URL rendering.
- [x] Friend avatars are returned only for the current user's accepted friends and are rendered in the Friends list and group member rows when the relationship allows access.
- [x] Group hard deletion is intentionally unsupported: owner close preserves member read access and shared history. Avatar objects have explicit removal controls and Storage delete policies.
- [ ] No feature, E2E, browser, or manual QA was run; all multi-account and storage privacy acceptance remains Phase 9.

- [x] Added recipient-controlled friend-request permission. Discovery results show when a player is not accepting requests, and the server rejects requests while disabled.


### Phase 7 implementation update — 2026-11-04
- [x] Accessibility foundation shipped across routes: skip link targets a focusable main landmark, keyboard focus is visible, reduced-motion preferences are respected, forced-colors focus remains visible, status/error feedback uses live regions, and message history exposes log semantics.
- [x] Added a shared language provider and persistent English/Indonesian selector. Primary chat actions, navigation, community tabs, notification headings/actions/categories, account security headings/forms, and date formatting follow the selected locale.
- [x] Push provider/cost/privacy evaluation completed. Firebase Cloud Messaging lists Cloud Messaging as no-cost, but it adds Google as a processor/dependency. Direct Web Push with VAPID avoids a separate push SDK/provider contract, but still sends through browser push services and requires a service worker, explicit opt-in, secure storage of subscription endpoints/keys, unsubscribe/expiry cleanup, and operational monitoring. Apple's Web Push documentation supports Home Screen web apps on iOS/iPadOS 16.4+ and requires permission from a user gesture and an active service worker. MDN notes that subscription endpoints are capability URLs and must be kept secret.
- [x] Decision: no push provider, external SDK, subscription table, or push service was added. Current in-app inbox and realtime notifications remain the supported delivery path. Revisit direct Web Push after PWA/service-worker foundations and explicit approval.
- [x] Non-Production read-only verification: chat_attachments, chat_message_pins, chat_message_reactions, and notification tables are RLS-enabled; the attachment bucket is private with a 10 MiB limit and the existing MIME allow-list. Public attachment, reaction, notification, and pin RPC entry points inspected are not executable by anon; authenticated-only entry points use invoker security.
- [x] No new database migration was needed for Phase 7; media and pinned-message migrations are already recorded in the isolated Non-Production migration history.
- [ ] Feature QA, accessibility audit with assistive technology, translation review, multi-account media privacy checks, and E2E remain deferred to Phase 9.


### Phase 8 implementation closeout — 2026-11-04
- [x] Added Chat-only personal-data export Edge Function source and account-settings download UI. The endpoint requires a recent authenticated session, derives the subject from the verified Auth UUID, uses fixed Chat table/column filters, excludes other users’ private content and credentials, and returns a no-store JSON download. Deployment and privacy acceptance remain pending.
- [x] Set the local Supabase Auth password minimum to 12 characters; hosted Non-Production Auth settings remain unchanged and are a release gate.
- [x] Added operational logging/incident-response and deployment/environment-separation runbooks.
- [x] Recorded Free-plan, legal, monitoring, backup, performance, and Production approval constraints in `docs/audits/PHASE-8-CLOSEOUT-2026-11-04.md`.
- [x] Deployed `export-chat-account` to Non-Production (`npvlokuszipgwrdipeoi`) as version 1 with `verify_jwt=true`; confirmed ACTIVE status in the project function inventory. No export request was executed.
- [x] Added and applied migration `20261103190412_phase8_chat_fk_indexes` to Non-Production; all 12 indexes were confirmed in `pg_indexes`, and the performance advisor no longer reports unindexed Chat foreign keys.
- [ ] No tests or QA were run. All acceptance remains deferred to Phase 9. No push or deployment was performed.

# Vendrith Chat — Data Lifecycle, Export & Account Deletion

**Status:** policy proposal and implementation design; no automated retention or account deletion job is enabled.
**Scope:** Vendrith Chat Non-Production schema and its private attachment bucket.
**Production:** no changes or access authorized by this work.

## 1. Data inventory and ownership boundaries

| Data | Examples | Current lifecycle behavior |
|---|---|---|
| Conversation content | `chat_conversations`, `chat_members`, `chat_messages` | Conversation deletion cascades to messages and memberships. User IDs in Chat rows are not consistently foreign-keyed to `auth.users`. |
| Message metadata | `chat_message_pins`, `chat_message_reactions` | Cascades when the parent message/conversation is deleted. |
| Social graph | `chat_blocks`, `chat_friend_requests`, `chat_friendships`, `chat_profiles`, `chat_presence` | User identifiers are stored in Chat-owned rows; the current schema does not consistently cascade from Auth user deletion. |
| Notifications | `chat_notifications`, `chat_notification_preferences` | Conversation notifications cascade with conversation deletion; account-level cleanup must be explicit. |
| Moderation | `chat_group_reports`, `chat_group_moderation_events` | Conversation deletion cascades. Report/message references can be nulled, but reporter/target/actor identifiers are not all Auth foreign keys. |
| Attachments | `chat_attachments` metadata and `vendrith-chat-attachments` Storage objects | Metadata is in Postgres; bytes are in private Storage. Database row deletion alone does not delete the object bytes. |
| Auth/session data | Supabase `auth.users`, sessions, identities | Managed by Supabase Auth; do not expose the Auth schema through the client API. |

The current schema inventory found no Chat table foreign keys from Chat user-identity columns to `auth.users`. Therefore, deleting an Auth user alone does **not** reliably clean up all Chat rows. Storage objects must be removed through the Storage API; deleting Storage metadata with SQL is not a valid file-deletion procedure.

## 2. Proposed retention schedule (requires product/legal approval)

These are conservative starting defaults, not active database jobs and not a legal determination.

| Data class | Proposed retention | Handling |
|---|---:|---|
| Active conversation messages | While the conversation remains active | Keep available to its members; apply sender-requested edit/soft-delete behavior already supported by the product. |
| Deleted/closed conversation content | 30-day recovery window after an explicit deletion request, then permanent purge | Purge parent conversation through an authorized server workflow so cascades run. Closed groups alone are not automatically purged. |
| Pending attachment uploads | 24 hours maximum | Remove stale object through Storage API, then remove its metadata row. The current upload confirmation window is shorter; the 24-hour cleanup is a proposed orphan-cleanup bound. |
| Ready attachments | Same lifecycle as their parent conversation | Remove object bytes through Storage API before/with metadata cleanup. |
| Notifications | 90 days | Purge old notification rows; do not log message bodies in operational logs. |
| Presence | 30 days | Presence is ephemeral; keep only the current row per account and remove stale entries. |
| Friend requests and block edges | While the account relationship exists | Remove or anonymize on account deletion; do not silently expire active blocks. |
| Moderation reports and actions | 365 days after resolution | Restrict access to authorized moderators; preserve only the minimum evidence needed for abuse review or a legal hold. |
| Rate-limit/security events | 30 days | Retain actor identifier, operation, timestamps and counters only; never message bodies or secrets. |
| Backup copies | According to the actual Supabase plan and separately managed off-site policy | A restore may reintroduce data deleted after the backup. Apply deletion again after restore where required. |

A legal hold or an active safety investigation pauses deletion only for the minimum relevant records, with an access-restricted reason and review date. Do not keep all account content indefinitely merely because one moderation record is on hold.

## 3. Personal data export design

Export is a server-side operation after the requester has reauthenticated and the server has verified the caller's identity. It must never accept an arbitrary user ID from the browser as the export subject.

Include, where applicable:

- Chat profile and privacy settings.
- Friend requests, accepted friendships, and block relationships involving the requester.
- Conversation membership and conversation metadata visible to the requester.
- Messages authored by the requester, plus the minimum context needed to identify their conversations. Do not export other participants' private account data.
- Reactions, pins created by the requester, and notifications addressed to them.
- Attachment metadata and a separate authenticated download path for files the requester is entitled to access.
- A machine-readable manifest with export timestamp, schema version, and omitted categories/reasons.

The export must not contain service-role credentials, access tokens, password hashes, private keys, other users' Auth records, or private attachment URLs that bypass authorization. Deliver as a short-lived, one-time download; delete the generated archive after 24 hours. Record only export job metadata, not the archive contents, in operational logs.

## 4. Account deletion design — shared-message policy approved

A safe deletion workflow must be a server-side job using Supabase Admin credentials stored only in server secrets. The browser must not receive the service-role/secret key.

Required sequence:

1. Reauthenticate the requester and require explicit confirmation. Explain what is deleted, what may remain in shared conversations, and any legally required retention.
2. Create an idempotent deletion job and immediately prevent new sign-ins/refreshes for the account. Account deletion must not rely on a client-side delete of `auth.users`.
3. Enumerate every attachment object uploaded by the account. Delete the object bytes through the Supabase Storage API, then delete metadata. Handle retries and partial failures.
4. Remove account-only data: profile, presence, notification preferences, notifications, blocks, friend requests, friendship edges, and reactions authored by the account.
5. Resolve memberships and authored messages according to the approved shared-content policy below. The current schema does not provide a safe automatic cascade from Auth deletion for these identifiers.
6. Delete the Auth user through the Supabase Admin API only after owned Storage objects have been removed. Verify the Auth user is gone and no account-only rows or Storage objects remain.
7. Notify the requester, retain a minimal deletion receipt without message content, and retry failed cleanup steps safely.

**Approved product decision (2026-11-03): Option A.** Messages authored by a deleted account remain in shared conversations and display the generic author label **“Deleted account”**. The original username, display name, avatar, email, and other public profile fields must no longer be returned by conversation-profile RPCs. Keep the stable sender UUID only as an internal tombstone key so message ownership, reply references, reactions, moderation evidence, and conversation history remain coherent. Do not expose that UUID in the UI or public directory.

Implementation must preserve message bodies and timestamps for shared history while removing account-only social edges, presence, notifications, preferences, and owned attachment objects. A tombstoned profile must be excluded from search, friend lists, requests, and online presence. The deletion job must be idempotent and retryable.

Still unresolved before full deletion-job activation: group ownership transfer (transfer to an eligible existing admin/member or block deletion until transferred), open moderation reports/legal holds (retain only minimum required pseudonymous evidence), and the final retention/purge timing. Until those workflows exist, the product must not advertise account deletion as fully available; any operator-assisted deletion remains restricted to Non-Production.

## 5. Deletion safety rules

- Never delete Storage bytes by issuing SQL against `storage.objects`; use the Storage API.
- Never run bulk deletion against Production during this phase.
- Never use `TRUNCATE`, broad `DELETE`, or an unscoped Admin API call for account cleanup.
- Every cleanup operation must be scoped to one verified Auth UUID, idempotent, auditable, and retryable.
- Backups may contain records that were deleted after the backup was taken; restore procedures must include a post-restore deletion reconciliation.
- Keep message bodies, attachment contents, access tokens, and credentials out of logs.

# Phase 4 — Backend & Database Audit

**Date:** 2026-11-04
**Environment:** Vendrith Non-Production E2E (npvlokuszipgwrdipeoi, ap-southeast-1)
**Repository branch:** feat/pinned-messages
**Repository baseline:** 1e5975e5280d2f9d4ec738cc8065225397b33b89
**Scope:** Read-only database/catalog inspection and repository documentation reconciliation. No Production database, Auth configuration, Storage bucket, or project settings were queried or modified; project listing was used only to distinguish the approved Non-Production project.

## Outcome

**Implementation and migration-source reconciliation are complete for Phase 4.** The deployed Non-Production Chat schema already contains the required backend capabilities. No duplicate tables or speculative schema changes were added. Authorization-denial tests and clean-environment rebuild rehearsal remain deferred to Phase 9 under the implementation-first policy.

## Repository and migration source

- Repository worktree was clean before documentation changes.
- Active branch remained feat/pinned-messages; no branch switch was performed.
- The Non-Production migration history contains 37 Chat migration entries from 20261101122649 through 20261103175205.
- The repository contains 37 corresponding Chat SQL migration files.
- Previously missing social/group migration sources are now tracked.
- Existing remote migrations were not reapplied. No database reset, destructive DDL, or data mutation was performed.

## Database catalog findings

| Area | Read-only finding |
|---|---:|
| Chat-owned tables | 16 |
| Chat tables with RLS enabled | 16/16 |
| Explicit Chat SELECT policies | 11 |
| Chat constraints | 78 |
| Chat indexes | 39 |
| Chat functions inspected across public and chat_private | 98 |
| Chat tables without RLS | 0 |
| Chat tables with direct anonymous grants | 0 |
| Chat functions with anonymous/PUBLIC EXECUTE ACL | 0 |

The 11 explicit SELECT policies scope reads to conversation members, relationship participants, or the current profile owner. Tables without a policy remain deny-by-default; their intended access is through constrained RPC or server workflows rather than direct table access.

The database catalog showed no anonymous or PUBLIC execute ACLs for Chat functions. Public RPC entry points are SECURITY INVOKER. Privileged implementation helpers are located in chat_private, which is not included in the repository's configured exposed API schemas and has no anonymous schema USAGE. The session inventory RPC is the reviewed public-schema SECURITY DEFINER exception: it uses search_path = '', derives the principal from auth.uid(), returns non-secret session metadata, and is executable by authenticated only.

## Core data integrity

Catalog inspection confirmed constraints and indexes supporting:
- Canonical Auth UUID foreign keys for player identity.
- Unique conversation membership pairs and direct-conversation keys.
- Message idempotency by conversation, sender, and client message UUID.
- Bounded message body and controlled state/role values.
- Stable conversation history ordering and pagination.
- Unique group pins/reactions and inbox/presence/profile lookup paths.

## Private attachment storage

The vendrith-chat-attachments bucket is configured as private, with a 10 MiB object limit and an explicit MIME allow-list. Storage policies inspected:
- Allow object reads only for authenticated users who remain members of the conversation and whose attachment metadata is ready.
- Allow upload only for the authenticated uploader with a recent pending attachment metadata authorization.
- Attachment preparation also enforces conversation membership, closed-conversation rejection, MIME/size limits, 100 MiB account storage quota, and 25 MiB daily upload quota in the privileged implementation.

## Explicit exclusions and deferred work

- No Production World of Vendrith database, Auth configuration, Storage bucket, project settings, or data was queried or modified.
- No unit tests, E2E, browser checks, manual acceptance, QA, or release verification were run.
- No feature tests were run against the Non-Production project.
- A clean-environment migration replay/rebuild rehearsal remains deferred to Phase 9; the current Non-Production project was not reset or replayed.
- Cross-user, non-member, removed-member, anonymous, idempotency, and attachment authorization-denial tests remain deferred to Phase 9.
- Supabase Auth service-level password policy settings remain a Phase 3/Phase 8 configuration follow-up, not a Phase 4 database schema change.

## Conclusion

Phase 4's backend/database implementation and migration-source reconciliation are complete in Non-Production. This report records catalog and source evidence only; it does not certify end-to-end behavior or production readiness.

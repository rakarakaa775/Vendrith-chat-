# Phase 8 — Security, Operations & Production Preparation Closeout

**Date:** 2026-11-04
**Repository branch:** `feat/pinned-messages`
**Supabase scope:** Vendrith Chat Non-Production E2E (`npvlokuszipgwrdipeoi`) only
**Production:** not accessed or modified
**Tests/QA:** not run; deferred to Phase 9
**Git push/Vercel deploy:** not performed
**Supabase Edge Function deploy:** export function deployed to Non-Production only

## Implemented

- Added a personal-data export Edge Function and account-settings UI. It verifies a registered Auth user and recent authentication, derives the export subject from the verified Auth UUID, and uses fixed Chat-only table and column allow-lists.
- Export includes the caller's Chat profile, own membership rows and conversation metadata, authored messages, relationships/blocks, notifications/preferences, own presence, reactions/pins, uploaded attachment metadata, group invitation activity, reports submitted, and moderation actions authored.
- Export excludes other participants' message bodies/profile records, incoming moderation evidence, attachment bytes and internal Storage paths, credentials/tokens, moderator-authored resolution details, and World of Vendrith game/editor/runtime records. Response is an immediate JSON attachment with `private, no-store`; no persistent archive is created.
- Deployed `export-chat-account` to the approved Non-Production project as version 1 with `verify_jwt=true`. The function inventory confirms `ACTIVE` status. No Production function deployment is authorized.
- Aligned local Supabase Auth configuration with the application's 12-character password minimum. This changes local configuration only; hosted Non-Production Auth settings remain unchanged.
- Added `docs/operations/OBSERVABILITY-INCIDENT-RUNBOOK.md` for safe structured logging, service signals, incident severity, response, and retention boundaries.
- Added `docs/DEPLOYMENT-ENVIRONMENTS.md` for local/Non-Production/Production separation, secret scopes, build/deploy controls, and rollback.
- Existing `docs/DATA-LIFECYCLE.md` and `docs/operations/BACKUP-RESTORE-RUNBOOK.md` remain the authoritative retention, deletion, and manual recovery references. No retention purge, automated backup schedule, or restore was executed.
- Added and applied migration `20261103190412_phase8_chat_fk_indexes` to Non-Production. It creates 12 indexes for Chat foreign-key columns identified by the Supabase performance advisor.

## Security design decisions

- The export subject is never accepted from request JSON; it is the verified `auth.getUser(token).id`.
- A request must carry a recently authenticated, non-anonymous session (maximum 10 minutes since `auth_time`).
- Privileged reads are constrained to a static Chat table/column allow-list and the verified user UUID; conversation metadata is fetched only for conversations in the caller's membership rows.
- Export errors return stable generic codes. Logs contain only a fixed event category and timestamp, never row content, credentials, query values, or exception details.
- The account deletion policy remains the previously approved shared-message policy: shared authored messages are retained under the generic “Deleted account” presentation; account-only data and owned attachment objects are cleaned through the dedicated workflow.

## Operational and platform limitations

- Hosted Auth minimum password length still needs to be set to 12 in Supabase Dashboard → Authentication → Password Security. A read-only `supabase config diff --remote=npvlokuszipgwrdipeoi` attempt could not authenticate because the Codespace has no `SUPABASE_ACCESS_TOKEN`; the connected Supabase tools do not expose an Auth-config write action. No secret was requested or copied into chat.
- Supabase leaked-password protection is a Pro-plan feature; no paid upgrade was authorized.
- The current Non-Production organization is Free. Automated daily backups and a separate encrypted off-site Storage backup destination are not configured. The runbook defines manual database and Storage backup/restore steps; no backup or restore was run.
- No external monitoring SDK, paid log drain, alert paging provider, or automated retention/legal-hold scheduler is configured. Operational requirements and response procedure are documented; activation needs an approved owner/provider.
- Supabase security advisor reports one reviewed `SECURITY DEFINER` warning for `public.chat_list_my_sessions()`. This is the previously audited authenticated-only session inventory exception; it checks `auth.uid()` and uses a fixed empty `search_path`. RLS-enabled/no-policy INFO findings on Chat-private and RPC-only tables are intentional deny-by-default boundaries, not public table access.
- Large-group pagination/workload acceptance, clean-environment schema reconstruction, and all behavior/security acceptance remain Phase 9 gates.

## Evidence and validation boundary

- Repository inspection confirmed the existing 50-message cursor pagination and Non-Production-only project guard.
- The performance advisor initially identified 12 Chat foreign-key columns without covering indexes. All 12 indexes were confirmed via a read-only `pg_indexes` query after migration; a subsequent performance-advisor read returned no remaining unindexed Chat foreign-key findings.
- The migration history reports version `20261103190412` with name `phase8_chat_fk_indexes`; the repository migration filename matches that exact version.
- The Non-Production schema inventory was read to identify export fields. No user rows were modified.
- `npm run typecheck`, `npm run build`, and `git diff --check` passed. The Edge Function deployment succeeded and its `ACTIVE`/JWT-verification metadata was confirmed.
- No feature tests, unit tests, E2E, browser/manual checks, deletion/export execution, restore rehearsal, or Production operation was performed. Export privacy acceptance remains Phase 9.
- No Git push or Vercel deployment was performed.

## Remaining release gates

1. Configure hosted Non-Production Auth minimum password length to 12 in Supabase Dashboard → Authentication → Password Security.
2. Provision encrypted database backups and an independent encrypted Storage backup destination, or continue with the documented manual backup procedure under an approved operational schedule. No backup/restore was run.
3. Assign monitoring/incident ownership and activate alert rules; no external alerting provider or paging integration is configured.
4. Phase 9 must verify export isolation, recent-auth rejection, data completeness, and non-disclosure of other users' private data using disposable identities.
5. Complete group-scale performance review and clean-environment schema reconstruction rehearsal in Phase 9.
6. Obtain separate approval before any Production integration or changes.

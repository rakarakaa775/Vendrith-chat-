# Phase 8 — Security, Operations & Production Preparation Closeout

**Date:** 2026-11-04  
**Repository branch:** `feat/pinned-messages`  
**Supabase scope:** Vendrith Chat Non-Production E2E (`npvlokuszipgwrdipeoi`) only  
**Production:** not accessed or modified  
**Tests/QA:** not run; deferred to Phase 9  
**Push/deploy:** not performed

## Implemented in this change set

- Added a server-side personal-data export Edge Function source at `supabase/functions/export-chat-account/`. It verifies a registered Auth user and a recent authentication timestamp, derives the export subject from the verified Auth UUID, and applies a fixed allow-list of Chat-owned tables/filters.
- Export includes the caller's Chat profile, own membership rows and conversation metadata, authored messages, relationships/blocks, notifications/preferences, own presence, reactions/pins, uploaded attachment metadata, group invitation activity, reports submitted, and moderation actions authored (moderation note text omitted).
- Export excludes other participants' message bodies/profile records, incoming moderation evidence, attachment bytes and signed URLs, credentials/tokens, and World of Vendrith game/editor/runtime records. Response is an immediate JSON attachment with `private, no-store`; no persistent archive is created.
- Added account-settings UI for password reauthentication and downloading the export. The export function source has **not** been deployed; the UI and function are part of the unpushed repository change only.
- Aligned local Supabase Auth configuration with the application's 12-character password minimum. This changes local Supabase configuration only; it does not update hosted Non-Production Auth settings.
- Added `docs/operations/OBSERVABILITY-INCIDENT-RUNBOOK.md` covering safe structured logging, signals, incident severity, response, and retention boundaries.
- Added `docs/DEPLOYMENT-ENVIRONMENTS.md` covering local/Non-Production/Production separation, secret scopes, build/deploy controls, rollback, and Production blockers.
- Existing `docs/DATA-LIFECYCLE.md` and `docs/operations/BACKUP-RESTORE-RUNBOOK.md` remain the authoritative retention, deletion, and manual recovery references. No retention purge, automated backup schedule, or restore was executed.

## Security design decisions

- The export subject is never accepted from request JSON; it is the verified `auth.getUser(token).id`.
- A request must carry a recently authenticated, non-anonymous session (maximum 10 minutes since `auth_time`).
- All privileged reads are constrained to a static Chat table/column allow-list and the verified user UUID; conversation metadata is fetched only for conversations in the caller's membership rows.
- Export errors return stable generic codes. Logs contain only a fixed event category and timestamp, never row content, credentials, query values, or exception details.
- The account deletion policy remains the previously approved shared-message policy: shared authored messages are retained under the generic “Deleted account” presentation; account-only data and owned attachment objects are cleaned through the dedicated workflow.

## Operational and platform limitations

- The personal export Edge Function is source-complete but awaits a separately approved deployment to the Non-Production project. No production function deployment is authorized.
- `minimum_password_length = 12` is set in local `supabase/config.toml`; hosted Auth settings are unchanged. The hosted Auth password minimum must be reviewed/configured separately in the Non-Production dashboard before release.
- Supabase leaked-password protection is a Pro-plan feature according to current Supabase documentation; no paid upgrade was authorized.
- The current Non-Production organization is Free. Automated daily backups and a separate encrypted off-site Storage backup destination are not configured. The runbook defines manual database and Storage backup/restore steps; no backup or restore was run.
- No external monitoring SDK, paid log drain, alert paging provider, or automated retention/legal-hold scheduler is configured. Operational requirements and response procedure are documented; activation needs an approved owner/provider.
- Group-scale pagination/performance tuning, clean-environment schema reconstruction, and all behavior/security acceptance remain open for Phase 9 rather than being claimed as complete.

## Evidence and validation boundary

- Repository inspection confirmed the existing 50-message cursor pagination and Non-Production-only project guard.
- The Non-Production schema inventory was read to identify Chat table fields used by the export allow-list. No rows were modified and no migration was applied.
- No feature tests, unit tests, E2E, browser/manual checks, deletion/export execution, restore rehearsal, or Production operation was performed.
- No commit, push, or deployment is implied by this report; repository status and static validation are recorded in the final handoff.

## Remaining release gates

1. Review the export field allow-list and deploy `export-chat-account` to Non-Production with JWT verification enabled.
2. Phase 9 must verify export isolation, recent-auth rejection, data completeness, and non-disclosure of other users' private data using disposable identities.
3. Configure hosted Non-Production Auth minimum password length to 12; decide whether leaked-password protection is worth a paid plan.
4. Provision and verify encrypted database plus Storage backups and rehearse restore in a disposable Non-Production project.
5. Assign operational monitoring/incident ownership and activate alert rules.
6. Complete group-scale performance review and clean-environment schema reconstruction rehearsal.
7. Obtain separate approval before any Production integration or changes.

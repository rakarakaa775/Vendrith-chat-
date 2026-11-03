# Vendrith Chat — Phase 8 Security & Operations Baseline

**Date:** 2026-11-03
**Environment inspected/changed:** Vendrith Chat Non-Production only (`npvlokuszipgwrdipeoi`)
**Production:** Not accessed or modified
**Feature tests/QA:** Not run, per instruction

## Migration reconciliation

The Non-Production migration history contained nine Chat migrations that were absent from the current repository migration directory. Their definitions were recovered from the existing `Vendrith-chat-phase2` worktree and copied into this branch. The destination filenames use the exact versions and names recorded by Supabase:

- `20261103032402_chat_social_graph_v1.sql`
- `20261103032544_chat_social_directory_rpcs_v1.sql`
- `20261103034300_chat_conversation_profiles_v1.sql`
- `20261103035600_chat_friend_presence_v1.sql`
- `20261103040851_chat_profile_presence_column_grants_v1.sql`
- `20261103045533_chat_group_conversations_v1.sql`
- `20261103045720_chat_group_two_member_minimum_v1.sql`
- `20261103051345_group_reporting_moderation_v1.sql`
- `20261103051548_group_report_resolution_validation_v1.sql`

The original source worktree was not modified. These nine historical migrations were **not** reapplied. A clean-environment replay/reconstruction rehearsal remains outstanding.

## Database security observations

- All inventoried `public.chat_*` tables had RLS enabled.
- `chat_group_reports`, `chat_group_moderation_events`, `chat_notification_preferences`, and `chat_presence` had no direct table policies. The inspected grants showed no direct `SELECT` for `anon` or `authenticated`; these are currently RPC-mediated tables. This is intentional only while all access remains through the reviewed RPCs.
- `chat_private.rate_limit_events` is an internal table with RLS enabled and no policies; no direct public-role access was identified in this review.
- Internal `chat_private` privileged functions used an empty `search_path`; `anon` could not execute the inventoried private functions.
- Two attachment RPCs were exceptions to the private-function pattern: they were `SECURITY DEFINER` functions in `public`. Their implementations have now moved to `chat_private.prepare_attachment` and `chat_private.confirm_attachment`. The public `chat_prepare_attachment` and `chat_confirm_attachment` entry points are now `SECURITY INVOKER` wrappers. Both private functions reject anonymous Auth identities, require authenticated execution, and preserve uploader/conversation checks and attachment quotas.
- Post-migration metadata confirmed both public wrappers are not `SECURITY DEFINER`, `anon` execution is false, and authenticated execution is true. Private implementations remain `SECURITY DEFINER`, use an empty `search_path`, deny `anon`, and grant execution only to `authenticated`.
- Supabase Security Advisor reported leaked-password protection disabled. This Auth setting remains a Non-Production dashboard/configuration follow-up; it was not changed during this pass.

## Advisor scope and interpretation

The project-level Security Advisor reports many findings across the shared Supabase project, including World of Vendrith game tables and functions. Those global findings were not treated as Chat-specific defects and were not bulk-modified. Chat tables without policies were individually checked for direct public-role table grants before being classified as RPC-only.

## Remaining Phase 8 work

1. Define retention windows and implement user data export/deletion behavior.
2. Document backup, restore, recovery objectives, and a recovery runbook.
3. Define operational logs, error reporting, monitoring, alerting, and incident response without logging message bodies, secrets, or private attachment URLs.
4. Enable and document leaked-password protection for the Non-Production Auth project after configuration review.
5. Document environment separation and deployment/secret configuration.
6. Prepare the future World of Vendrith identity integration plan; no production integration is authorized.
7. Rehearse a clean Non-Production schema rebuild from the now-reconciled repository migrations without touching Production.

## Verification boundaries

This audit used repository inspection, Supabase migration history, catalog metadata, function definitions, grants, RLS/policy inventory, and a post-migration metadata query. It did not run unit, integration, browser, E2E, or manual feature tests. It does not certify the full Chat application as production-ready.

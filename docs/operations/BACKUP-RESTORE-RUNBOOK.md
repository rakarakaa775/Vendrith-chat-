# Vendrith Chat — Backup & Restore Runbook

**Current project:** `Vendrith Non-Production E2E` (`npvlokuszipgwrdipeoi`)
**Region:** `ap-southeast-1`
**Database:** PostgreSQL 17
**Organization plan observed:** Free
**Production:** out of scope; do not use this runbook against Production without a separate approved change.

## 1. Current backup posture

The Non-Production project belongs to a Supabase Free organization. Supabase documentation states that Free projects do not receive automatic daily database backups; manual exports are required. Do not assume that a backup exists until an operator verifies it in the Dashboard or in the off-site backup store.

A Postgres database backup does **not** include the bytes stored through the Supabase Storage API. Vendrith Chat's private bucket `vendrith-chat-attachments` therefore requires a separate object backup. Database metadata without the corresponding file objects is not a complete attachment backup.

## 2. Provisional recovery objectives

| Objective | Proposed target | Notes |
|---|---:|---|
| RPO (database) | 24 hours | Only achievable if a daily manual backup completes and is verified. Free plan does not provide a guaranteed automatic schedule. |
| RPO (attachments) | 24 hours | Requires a matching object backup; database and object snapshots must be timestamped together. |
| RTO (Non-Production) | 8 hours | Planning target only; actual recovery time depends on project provisioning, data size, and manual reconfiguration. |
| Off-site retention | 30 days | Encrypt backups at rest; restrict access to project operators; expire old copies securely. |

These targets are proposals and are not an SLA. A production service would need a separately approved budget and backup tier.

## 3. Manual database backup

Run from a trusted workstation/Codespace with the Supabase CLI installed and a verified Non-Production database connection string. Do not commit the connection string or backup files to Git.

```bash
umask 077
mkdir -p "$HOME/vendrith-backups/non-production"
export BACKUP_DIR="$HOME/vendrith-backups/non-production"
export SUPABASE_DB_URL='REPLACE_WITH_NON_PRODUCTION_DATABASE_CONNECTION_STRING'
STAMP="$(date -u +%Y%m%dT%H%M%SZ)"

# Supabase CLI excludes managed schemas such as auth and storage.
# Capture user-managed schema and data as separate, portable SQL files.
supabase db dump --db-url "$SUPABASE_DB_URL" \
  --file "$BACKUP_DIR/vendrith-chat-$STAMP-schema.sql"
supabase db dump --db-url "$SUPABASE_DB_URL" --data-only --use-copy \
  --file "$BACKUP_DIR/vendrith-chat-$STAMP-data.sql"

# Capture custom database roles separately when the project uses any.
supabase db dump --db-url "$SUPABASE_DB_URL" --role-only \
  --file "$BACKUP_DIR/vendrith-chat-$STAMP-roles.sql"

sha256sum "$BACKUP_DIR/vendrith-chat-$STAMP-"*.sql \
  > "$BACKUP_DIR/vendrith-chat-$STAMP-SHA256SUMS"
```

Use the actual connection string for the Non-Production project only. Avoid shell history leakage; prefer a protected environment injection rather than typing secrets into a command. Store the files in encrypted off-site storage with restricted access. The Supabase CLI dump excludes managed schemas such as `auth` and `storage`; it is not a complete Supabase project backup. Auth settings/users, Storage bucket configuration and object bytes, Realtime configuration, Edge Functions, extensions, API keys, and deployment secrets need separate documented recovery steps. Do not assume a database dump reconstructs all managed project configuration.

## 4. Attachment object backup

Back up the private bucket `vendrith-chat-attachments` separately using the Supabase Storage API or the project's supported S3-compatible endpoint. Preserve object paths exactly and produce a manifest containing path, byte size, content type, checksum, and capture timestamp. Encrypt the backup and manifest. Do not expose bucket credentials or signed URLs in Git, issue comments, or logs.

A successful database dump without the matching Storage objects is an incomplete recovery point. SQL deletion from `storage.objects` is not a substitute for Storage API operations.

## 5. Restore procedure — Non-Production only

1. Declare a maintenance window and stop application writes to the target Non-Production project.
2. Confirm project ref and target name twice: `npvlokuszipgwrdipeoi` / `Vendrith Non-Production E2E`. Never infer the target from a remembered dashboard tab.
3. Preserve a copy of the current state before restore, if it is still readable.
4. Restore the selected database archive to a disposable/new Non-Production project first where possible. If restoring in place, obtain explicit approval because this replaces current database state and causes downtime.
5. Restore the matching Storage object snapshot and bucket configuration. Database restore alone does not restore Storage file bytes.
6. Reapply and verify Auth settings, Edge Functions, Realtime configuration, extensions, environment variables, and deployment secrets. Do not copy Production secrets into Non-Production.
7. Reconcile schema migration history against the exact repository commit used for the restore. Do not replay already-recorded migrations blindly.
8. Reconcile account deletion requests and moderation/legal holds created after the backup timestamp so deleted data is not unintentionally resurrected.
9. Verify authentication, RLS, RPC grants, private bucket access, and application connectivity before reopening writes. Run the formal restore rehearsal only in a disposable Non-Production target.
10. Record start/end times, selected backup timestamp, missing objects/configuration, recovery duration, and outcome. Do not record message bodies or credentials.

## 6. Backup schedule and ownership

Until an automated encrypted backup destination and schedule are provisioned, an operator must create and verify a manual backup before schema migrations or risky Non-Production maintenance. The proposed steady-state cadence is daily database + Storage backup, with a 30-day rolling off-site retention window and a quarterly restore rehearsal.

## 7. Incident checklist

- Identify whether the incident affects database rows, Storage objects, Auth, Realtime, or deployment configuration.
- Stop writes only when required to prevent further corruption; announce the impact.
- Preserve logs and the latest known-good backup metadata.
- Choose a recovery point before the incident, not simply the newest available file.
- Restore to a disposable Non-Production project first whenever feasible.
- Reconcile post-backup deletions, account closures, and moderation holds before reopening access.
- Document root cause and follow-up actions. Never test this runbook on Production as part of Phase 8.

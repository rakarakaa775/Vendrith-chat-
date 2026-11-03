# Vendrith Chat — Deployment & Environment Separation

**Status:** deployment contract and release checklist. This does not authorize production deployment or integration.

## Environment matrix

| Environment | Supabase project | Allowed purpose |
|---|---|---|
| Local development | Local Supabase or explicitly configured isolated sandbox | Development only; no production fallback. |
| Vendrith Chat Non-Production E2E | `npvlokuszipgwrdipeoi` | Current implementation, disposable test identities, migrations, and isolated feature verification. |
| World of Vendrith production identity authority | `ojtmfokjcirvjvhnbnos` | Future identity-integration target only. No Phase 8 Chat writes, migrations, Auth changes, Storage changes, or experiments. |

The application guard in `lib/supabase/config.ts` currently accepts only the Non-Production project URL and a publishable key. Missing configuration yields local preview; incomplete or different project configuration fails closed.

## Environment variables

Browser-safe values:
- `NEXT_PUBLIC_SUPABASE_URL` — approved Non-Production project during this phase.
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` — publishable key only; it is not an authorization boundary.

Server/Edge Function secrets (never use `NEXT_PUBLIC_`):
- `SUPABASE_SERVICE_ROLE_KEY` — only for narrowly scoped account deletion and personal export functions; never expose to browser code or client bundles.
- Platform-provided `SUPABASE_URL` and `SUPABASE_ANON_KEY` for Edge Function user-token verification.
- Future SMTP, VAPID, or monitoring credentials require separate approval and platform secret storage.

Do not commit `.env` files, tokens, database URLs, signing keys, privileged keys, export archives, or backups. Keep local, Codespaces, GitHub Actions, Vercel Preview, and Vercel Production secret scopes distinct. CI E2E secrets must point only to disposable Non-Production identities.

## Build and deploy contract

1. Confirm repository, branch, commit, and expected working tree.
2. Confirm environment variable names and project reference without printing secret values.
3. Install from the committed lockfile (`npm ci`).
4. Run static validation and the Phase 9 test/QA gate when authorized by the roadmap.
5. Build the exact commit intended for deployment.
6. Deploy to a Non-Production preview first and confirm its environment variables target `npvlokuszipgwrdipeoi`.
7. Review deployment output for accidental secret exposure; never print environment dumps.
8. Production promotion requires separate written approval, a reviewed rollback plan, and completion of Phase 9.

No automatic branch switching, force push, or deployment is part of this contract.

## Rollback

- Keep the last known-good deployment immutable and identify it by commit/deployment ID.
- Prefer application rollback over database rollback when the schema remains backward-compatible.
- Database rollback should be a forward corrective migration unless a separately approved recovery procedure requires a backup restore.
- Do not replay historical migrations or restore over the current Non-Production database without explicit approval.
- Preserve exact project reference and environment scope during rollback.

## Production blockers

- Phase 9 unit/integration/E2E/browser/manual acceptance and authorization-denial evidence.
- Clean-environment migration reconstruction rehearsal.
- Confirmed Auth password minimum, leaked-password protection decision, redirect allow-list, SMTP, and session settings on the intended identity authority.
- Automated encrypted database and Storage backup destination, verified restore rehearsal, and approved RPO/RTO.
- Legal review of retention, export, deletion, and legal-hold requirements.
- Operational alert rules, monitoring ownership, and incident escalation contacts.
- Separate approval and design for canonical World of Vendrith identity handoff. A shared Supabase project does not automatically provide cross-origin SSO.

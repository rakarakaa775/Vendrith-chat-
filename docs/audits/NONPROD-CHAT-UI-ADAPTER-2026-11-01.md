# Non-production Chat UI and Auth Recovery — 2026-11-01

**Repository:** `rakarakaa775/Vendrith-chat-`
**Branch:** `main`
**Scope:** Auth recovery UI and authenticated Chat UI wired to the isolated non-production Chat schema.

## Changes implemented

- Added Forgot Password request using Supabase Auth `resetPasswordForEmail`.
- Added a password reset page using `auth.updateUser`.
- Updated the PKCE callback to allow only the in-app destinations `/` and `/reset-password`; arbitrary redirect URLs remain disallowed.
- Added an authenticated main Chat UI. The server-verified Auth UUID is passed from the server page and used for member-scoped queries.
- The UI creates direct conversations through `chat_create_direct_conversation` and sends messages through `chat_send_message`.
- Message retries reuse the same client message UUID.
- The UI loads the latest 50 messages per conversation and offers manual refresh. Realtime is not enabled.
- Local preview remains available when non-production Supabase is not configured.

## Verification

- `npm run typecheck`: passed.
- `npm test`: 19 passed, 0 failed.
- `npm run test:e2e`: 3 passed; 1 Auth test skipped because explicit non-production Auth test configuration is not present.
- `npm run build`: passed; Next.js generated the `/`, `/login`, `/reset-password`, and `/test-chat` routes.
- `git diff --check`: passed.

## Not yet verified

- Actual delivery and redemption of password recovery email.
- Live sign-in, sign-out, session refresh, and recovery using a dedicated non-production account.
- Direct conversation creation and message send/read using two authenticated non-production users.
- Cross-user read isolation and idempotent retry against the live database from the main Chat UI.
- Realtime delivery, reconnect, and event recovery.

## Safety boundary

- No Supabase migration or remote database operation was performed during this implementation.
- No production Supabase project, key, Auth setting, or database was accessed.
- Existing repository changes were preserved. Changes remain uncommitted on `main` for review.

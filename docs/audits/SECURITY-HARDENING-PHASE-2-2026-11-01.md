# Vendrith Chat — Security Hardening Phase 2

Date: 2026-11-01
Target: Vendrith Non-Production E2E (`npvlokuszipgwrdipeoi`)
Repository: `rakarakaa775/Vendrith-chat-`
Working branch: `main`

## Safety boundaries

- Only the isolated Non-Production E2E Supabase project was modified.
- No Production World of Vendrith database, tables, or data were changed.
- Existing local user changes were preserved.
- No pull, checkout, reset, commit, or deployment was performed.
- No SMTP credentials, API secrets, or passwords were written to the repository.

## Phase 2C — Chat RPC abuse protection

Applied migration: `20261101155621_chat_rpc_rate_limits`

Objects changed are limited to `chat_private.rate_limit_events`, the internal limiter, and the two existing chat RPC implementation functions.

Initial server-side quotas:
- Create new direct conversations: 10 per user per rolling hour.
- Send messages: 30 per user per rolling minute.
- Send messages: 500 per user per rolling hour.

Controls:
- Authenticated non-anonymous identity is derived from `auth.uid()`.
- Per-user/action advisory transaction locks serialize concurrent quota checks.
- The rate-limit table has RLS enabled and no grants for `anon` or `authenticated`.
- The internal limiter function is not executable by `anon` or `authenticated` directly.
- Existing direct conversations can be reopened without consuming creation quota.
- Retrying a previously committed message with the same idempotency key and body does not consume quota again.
- A retry using the same idempotency key with a different body is rejected.
- Old events for the active user/action are opportunistically pruned after 24 hours.

## Verification

- Migration successfully applied to the Non-Production project.
- Database verification confirmed the rate-limit table exists and RLS is enabled.
- `anon` and `authenticated` have no table access to the rate-limit table.
- Neither role can execute the internal rate-limit function directly.
- Updated chat implementation functions retain an empty search_path.
- Transactional test accepted 30 messages, rejected message 31, and accepted a replay of message 1.
- The database test ended with ROLLBACK; test messages and rate-limit events were not persisted.
- TypeScript check passed.
- Unit tests: 19 passed, 0 failed.
- Playwright E2E: 3 passed, 1 skipped (Auth test requires a dedicated test configuration).

## Supabase Auth / SMTP work still pending

The available Supabase connector does not expose the hosted Auth SMTP/provider configuration or leaked-password setting for reading/updating. No Auth settings were changed.

Current official Supabase documentation states:
- Default SMTP is intended for development/testing, limited to 2 emails/hour, and sends only to pre-authorized organization team addresses.
- Custom SMTP is needed to send auth messages to arbitrary user addresses.
- Leaked-password protection is available on Pro plan and above.

Next manual/credential-dependent steps:
1. Choose and verify an SMTP provider/domain.
2. Obtain SMTP host, port, username, and password securely.
3. Configure custom SMTP in Supabase Dashboard > Authentication > Emails > SMTP Settings.
4. Test signup confirmation and password recovery to both test accounts.
5. Review Auth rate limits and CAPTCHA settings.
6. Confirm whether the project plan supports leaked-password protection; do not upgrade automatically.

## Repository state

- Branch remains `main`, previously observed 9 commits behind `origin/main`.
- Existing modified and untracked user files remain untouched.
- This audit report and the new rate-limit migration are additional untracked files.
- No commit or deployment was made.

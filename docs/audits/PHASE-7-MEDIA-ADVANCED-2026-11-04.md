# Phase 7 — Media & Advanced Features Implementation Audit

Date: 2026-11-04
Repository branch: feat/pinned-messages
Supabase scope: isolated Non-Production project npvlokuszipgwrdipeoi only
Policy: implementation/static validation only; no feature QA or E2E.

## Existing feature set carried into Phase 7

- Private conversation attachments: authenticated upload/download, pending metadata authorization, private Storage bucket, MIME allow-list, 10 MiB/file cap, 100 MiB/account quota, 25 MiB/day quota.
- Private notification inbox, per-category preferences, read/unread state, realtime refresh, and deep links.
- Persisted reactions and reply context.
- Author-only 15-minute message edit/soft-delete.
- Persisted pinned messages, maximum 10 per conversation.
- No new database migration was required for this Phase 7 pass; the attachment and pinned-message migrations were already present in Non-Production migration history.

## Delivered in this pass

### Accessibility foundations
- Global skip-to-content link targets the focusable main landmark on each route.
- Global focus-visible treatment supports keyboard navigation.
- Reduced-motion preference is respected; forced-colors focus remains visible.
- Notification/community/account/chat status and error messages use appropriate live-region semantics.
- Conversation history uses log semantics and file upload controls have explicit accessible names.
- Community navigation exposes the current section with aria-current.

### Localization foundations
- Added shared language context and persistent language selection.
- Supported locales: English and Bahasa Indonesia.
- The document lang attribute updates with the selected locale.
- Primary chat navigation/actions, community tabs, notification headings/actions/categories, account security headings/forms, and date formatting use locale-aware values.
- This is a starter dictionary, not a claim that every sentence in the application is translated.

### Push provider/cost/privacy evaluation
- Firebase Cloud Messaging currently lists Cloud Messaging as no-cost on its official pricing page, but it introduces an external provider and associated processing/dependency.
- Direct Web Push/VAPID avoids adding a separate push SDK/provider contract, but browser push services still relay the messages. Subscription endpoint URLs are capability URLs and must be treated as secrets; encryption keys and endpoints require strict ownership/RLS and deletion controls.
- Apple documents Web Push for Home Screen web apps on iOS/iPadOS 16.4+ and requires permission to be requested after direct user interaction plus an active service worker. Safari also requires a visible notification when a push is received.
- The repository currently has no service worker or PWA shell. Therefore push implementation is deferred. Existing persisted in-app notifications and Realtime refresh remain active. No push provider, SDK, subscription table, or external service was added.

## Non-Production read-only verification

- Existing Chat tables chat_attachments, chat_message_pins, chat_message_reactions, and notification tables are RLS-enabled.
- vendrith-chat-attachments is private, limited to 10 MiB, and uses the existing allow-list: JPEG, PNG, WebP, GIF, PDF, plain text, CSV, and DOCX.
- Inspected public RPCs for attachment prepare/confirm, reaction toggle, notification listing/read, and pin/unpin. The inspected public wrappers are not executable by anon; the returned wrappers use invoker security and are executable by authenticated.
- Migration history contains the attachment, attachment hardening, pinned-message, and notification migrations.
- No Production project was accessed or modified.

## Static validation

- npm run typecheck: passed.
- git diff --check: passed.
- npm run build: passed (Next.js optimized production compilation, lint/type validation, static page generation, and route build).
- No unit, integration, E2E, browser, manual, screen-reader, or visual accessibility QA was run, per the Phase 9 gate.

## Deferred to Phase 9

- Keyboard-only workflow acceptance and screen-reader/assistive-technology review.
- Contrast and WCAG audit, including all controls and dynamic states.
- Translation completeness and native-language review.
- Multi-account attachment authorization and download denial checks.
- Notification, reaction, reply, edit/delete, pin limit and pin permission E2E acceptance.

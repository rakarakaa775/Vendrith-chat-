# Graph report Vendrith Chat (Graphify)

- **Dibuat:** 7 Desember 2026
- **Alat:** Graphify (paket PyPI `graphifyy` 0.9.127), perintah `graphify update`. Ekstraksi kode berjalan lokal tanpa LLM, dan tidak ada isi file yang dikirim ke API mana pun.
- **Sumber:** salinan bersih (tanpa `.git` dan `node_modules`) dari branch `integration/reconcile-2026-11-06` pada commit `9b98bb4`. Branch itu belum digabung ke `main` (PR #3).
- **Cakupan:** 127 file, termasuk 44 file SQL migrasi (dibaca dengan ekstra `tree-sitter-sql`). Tujuh file tidak terklasifikasi (lock file, `.gitignore`, `config.toml`, dan sejenisnya).
- **Cara membaca:** laporan ini memetakan struktur kode dan dokumen: node yang paling terhubung, komunitas, dan hubungan antar file. Ia tidak menggantikan membaca kodenya, dan tidak menguji apakah kodenya benar.
- **Isi di bawah garis ini dihasilkan otomatis dan tidak diedit.** Untuk membuat ulang, jalankan `graphify update .` pada salinan bersih repo.

---

# Graph Report - graph-input  (2026-12-07)

## Corpus Check
- 127 files · ~69,642 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 7 file(s) not represented in the graph (top: .lock 3, (none) 2, .example 1)

## Summary
- 959 nodes · 1451 edges · 74 communities (52 shown, 22 thin omitted)
- Extraction: 100% EXTRACTED · 0% INFERRED · 0% AMBIGUOUS · INFERRED: 7 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- createSupabaseBrowserClient
- getSupabaseConfig
- chat-preview.tsx
- package.json
- CommunityClient
- env
- chat-deletion-worker.yml
- Phase-by-phase findings
- Vendrith Chat — Bolt.new Implementation Handoff
- Vendrith Chat — Implementation Roadmap
- Chat Engine — Phase 2 implementation checkpoint
- Vendrith Chat integration plan — 2026-11-06
- export-chat-account/index.ts
- compilerOptions
- Vendrith Chat — Non-Production Migration Reconciliation
- Vendrith Chat — Architecture
- Chat Persistence Contract — Draft for Review
- Vendrith Chat — Operations Runbook
- Vendrith Chat — World of Vendrith Identity Integration Contract
- Role sequence
- Repository Baseline Recheck — 2026-10-31
- Decisions
- Phase 8 implementation verification — 2026-11-04
- ADR 0004: Vendrith Chat Web Stack and Reference Scope
- chat-engine.d.mts
- ADR 0002: Canonical World of Vendrith player identity
- Foundation Verification — 2026-11-01
- Authentication Implementation Plan
- Vendrith Chat — Data Lifecycle, Retention, Export & Deletion
- ADR 0003: Shared Supabase Project for Vendrith
- Vendrith Chat — Deployment & Environment Separation
- Vendrith Chat — Security Baseline
- Vendrith Chat
- public.chat_messages
- WOV Authentication Contract Recheck — 2026-10-31
- 20261103184107_phase6_group_invites_and_avatars.sql
- Phase 8 — Supabase Advisor Snapshot
- Chat Engine — Authenticated Server UI Verification
- Realtime Hardening — Verification Record
- imports
- imports
- imports
- filter-conversations.d.mts
- realtime-messages.d.mts
- LOCAL_STORE_KEY
- MAX_MESSAGE_LENGTH
- public.chat_members
- 20261103032402_chat_social_graph_v1.sql
- public.chat_group_reports
- 20261103070441_chat_notifications_preferences_v1.sql
- browser.ts
- public
- 20261103183150_phase5_realtime_social_events.sql
- community-client.tsx
- 20261104151218_chat_deletion_export_operations_v1.sql
- 20261103045533_chat_group_conversations_v1.sql
- server-chat.tsx
- public.chat_attachments
- realtime-probe/page.tsx
- chat_private.enforce_rate_limit
- public.chat_list_my_sessions
- 20261103070327_chat_conversation_archive_v1.sql
- chat_private.update_group_metadata

## God Nodes (most connected - your core abstractions)
1. `public.chat_members` - 49 edges
2. `public.chat_conversations` - 46 edges
3. `createSupabaseBrowserClient()` - 41 edges
4. `public.chat_messages` - 27 edges
5. `public.chat_profiles` - 25 edges
6. `getSupabaseConfig()` - 23 edges
7. `public.chat_blocks` - 21 edges
8. `CommunityClient()` - 21 edges
9. `public.chat_friendships` - 18 edges
10. `createSupabaseServerClient()` - 18 edges

## Surprising Connections (you probably didn't know these)
- `handleSubmit()` --calls--> `createSupabaseBrowserClient()`  [EXTRACTED]
  app/forgot-password/page.tsx → lib/supabase/browser.ts
- `handleSubmit()` --calls--> `createSupabaseBrowserClient()`  [EXTRACTED]
  app/reset-password/page.tsx → lib/supabase/browser.ts
- `handleCreateConversation()` --calls--> `createSupabaseBrowserClient()`  [EXTRACTED]
  app/test-chat/test-chat-client.tsx → lib/supabase/browser.ts
- `ForgotPasswordPage()` --calls--> `createSupabaseBrowserClient()`  [EXTRACTED]
  app/forgot-password/page.tsx → lib/supabase/browser.ts
- `handleSubmit()` --calls--> `createSupabaseBrowserClient()`  [EXTRACTED]
  app/login/page.tsx → lib/supabase/browser.ts

## Import Cycles
- None detected.

## Communities (74 total, 22 thin omitted)

### Community 0 - "createSupabaseBrowserClient"
Cohesion: 0.21
Nodes (17): LoginPage(), handleSubmit(), resendConfirmation(), ServerChat(), createConversation(), deleteMessage(), downloadAttachment(), editMessage() (+9 more)

### Community 1 - "getSupabaseConfig"
Cohesion: 0.06
Nodes (38): ALLOWED_NEXT_PATHS, GET(), dynamic, GET(), safeError(), CommunityPage(), dynamic, metadata (+30 more)

### Community 2 - "chat-preview.tsx"
Cohesion: 0.09
Nodes (26): ChatPreview(), handleDownloadBackup(), handleResetLocalData(), handleSend(), saveMessage(), Conversation, conversations, createStore() (+18 more)

### Community 3 - "package.json"
Cohesion: 0.07
Nodes (31): localUrl, dependencies, next@^15.5.0, react@^19.1.0, react-dom@^19.1.0, @supabase/ssr@0.12.7, devDependencies, @playwright/test@^1.64.1 (+23 more)

### Community 4 - "CommunityClient"
Cohesion: 0.20
Nodes (15): CommunityClient(), addGroupMember(), cancelGroupInvitation(), createGroup(), editGroupMetadata(), inviteGroupMember(), perform(), reportGroupMember() (+7 more)

### Community 5 - "env"
Cohesion: 0.07
Nodes (29): E2E_ACCOUNT_1_EMAIL, E2E_ACCOUNT_1_PASSWORD, E2E_LOCAL_SUPABASE, E2E_SUPABASE_AUTH, NEXT_PUBLIC_ALLOW_LOCAL_SUPABASE_E2E, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, NEXT_PUBLIC_SUPABASE_URL, jobs (+21 more)

### Community 6 - "chat-deletion-worker.yml"
Cohesion: 0.10
Nodes (20): concurrency, cancel-in-progress, group, CHAT_DELETION_WORKER_SECRET, SUPABASE_URL, jobs, process, name (+12 more)

### Community 7 - "Phase-by-phase findings"
Cohesion: 0.10
Nodes (19): Changes made during this audit, Deferred work / release blockers, Hosted Non-Production follow-up — 2026-11-04, Integration audit follow-up — 2026-11-06, Phase 1 — Foundation, Phase 2 — Chat Engine, Phase 3 — Authentication & Identity, Phase 4 — Backend & Database (+11 more)

### Community 8 - "Vendrith Chat — Bolt.new Implementation Handoff"
Cohesion: 0.10
Nodes (20): 10. Reference documents, 1. Current verified baseline, 2. Product objective, 3. Non-negotiable architecture, 4. Environment safety, 5. Required implementation sequence, 6. Required tests, 7. Definition of done (+12 more)

### Community 9 - "Vendrith Chat — Implementation Roadmap"
Cohesion: 0.10
Nodes (20): Current implementation snapshot, Final deferred verification phase, Implementation update — 2026-11-03, Implementation update — 2026-11-04 (account lifecycle), Implemented in repository / recorded as applied in Non-Production, Integration assembly update — 2026-11-06, Integration verification update — 2026-11-06, Non-negotiable boundaries (+12 more)

### Community 10 - "Chat Engine — Phase 2 implementation checkpoint"
Cohesion: 0.11
Nodes (18): Backend preparation — non-production Auth foundation, Chat Engine — Phase 2 implementation checkpoint, CI result — authentication UI implementation, Code implementation, Email/password Auth and account recovery implementation — 2026-11-01, Findings before implementation, Follow-up verification — Playwright browser coverage, Implemented (+10 more)

### Community 11 - "Vendrith Chat integration plan — 2026-11-06"
Cohesion: 0.11
Nodes (17): Assembled-tree verification, Branch topology (all compared against `4887bd268da9f0fdd350cfbce70a2ce2d85ff2a1`), Current readiness, Disposable database replay, Dry-run merge results, Exact integration-worktree clean-room rehearsal — 2026-11-06 (latest), Findings and remediation, Focused worktree audit — 2026-11-06 (+9 more)

### Community 12 - "export-chat-account/index.ts"
Cohesion: 0.10
Nodes (17): @supabase/supabase-js@2.118.0, @supabase/supabase-js, corsHeaders, Json, allRows(), corsHeaders, EXPORT_COLUMNS, ORDER_COLUMNS (+9 more)

### Community 13 - "compilerOptions"
Cohesion: 0.11
Nodes (17): compilerOptions, allowJs, esModuleInterop, incremental, isolatedModules, jsx, lib, module (+9 more)

### Community 14 - "Vendrith Chat — Non-Production Migration Reconciliation"
Cohesion: 0.13
Nodes (14): `20261104071443_chat_private_session_list_rpc_hardening_v1.sql`, `20261104151218_chat_deletion_export_operations_v1.sql`, Additional catalog pass — constraints, triggers, and indexes, Additional nine historical sources recovered from local Git history, Catalog evidence collected (read-only), Chat migrations present in the database but missing from this repository, Current status, Disposable clean-database rehearsal — 2026-11-05 (+6 more)

### Community 15 - "Vendrith Chat — Architecture"
Cohesion: 0.15
Nodes (13): 10. Delivery stages, 11. Implementation-first execution policy, 12. Explicit non-goals, 1. Product boundary, 2. Selected technology, 3. Identity and session contract, 4. Environment boundary, 5. Current backend capabilities (+5 more)

### Community 16 - "Chat Persistence Contract — Draft for Review"
Cohesion: 0.15
Nodes (13): 10. Decisions requested, 1. Purpose and boundary, 2. Local adapter limitations, 3. Identity contract, 4. Proposed send operation, 5. Idempotency and transaction behavior, 6. Ordering and pagination, 7. Authorization and data model constraints (+5 more)

### Community 17 - "Vendrith Chat — Operations Runbook"
Cohesion: 0.15
Nodes (12): Attachment incident, Authentication or session incident, Authorization or privacy incident, Backup and restore readiness, Data loss or corruption, Environment safety, Incident response, Logging and privacy (+4 more)

### Community 18 - "Vendrith Chat — World of Vendrith Identity Integration Contract"
Cohesion: 0.17
Nodes (11): 10. Audit limitations, 1. Audit evidence, 2. Identity authority, 3. Proposed request authentication contract, 4. Browser session and cross-origin behavior, 5. Data ownership boundary, 6. Database and RLS requirements, 7. Environment separation (+3 more)

### Community 19 - "Role sequence"
Cohesion: 0.17
Nodes (11): 1. Roadmap, 2. Auditor, 3. Implementer, 4. QA Tester, 5. Integrator, 6. Verifikator, Completion states, Mandatory task record (+3 more)

### Community 20 - "Repository Baseline Recheck — 2026-10-31"
Cohesion: 0.18
Nodes (10): 1. Scope and method, 2. CI evidence, 3. Source baseline findings, 4. CI and reproducibility gaps, 5. Security boundary reaffirmed, 6. Recommended next sequence, 7. Verdict, Implemented (+2 more)

### Community 21 - "Decisions"
Cohesion: 0.18
Nodes (11): 1. Separate repository and domain ownership, 2. Canonical player identity, 3. Web application stack, 4. Local-first, isolated development, 5. Server-authoritative security, 6. Dependency-driven delivery, ADR 0001: Vendrith Chat foundation decisions, Consequences (+3 more)

### Community 22 - "Phase 8 implementation verification — 2026-11-04"
Cohesion: 0.20
Nodes (9): Disposable local database validation update — 2026-11-04, Hosted Non-Production migration update — 2026-11-04, Implemented in the audit worktree, Latest hosted function versions, Phase 8 implementation verification — 2026-11-04, Release blockers / follow-up, Scope and safety, Verification results (+1 more)

### Community 23 - "ADR 0004: Vendrith Chat Web Stack and Reference Scope"
Cohesion: 0.20
Nodes (10): ADR 0004: Vendrith Chat Web Stack and Reference Scope, Consequences, Context, Decision, Defer until the direct-message foundation is stable, Explicitly do not copy, Include in the initial product design, Initial MVP scope (+2 more)

### Community 26 - "ADR 0002: Canonical World of Vendrith player identity"
Cohesion: 0.22
Nodes (5): ADR 0002: Canonical World of Vendrith player identity, Consequences, Context, Decision, Deferred

### Community 27 - "Foundation Verification — 2026-11-01"
Cohesion: 0.25
Nodes (7): Application verification, CI changes prepared, Dependency and security verification, Foundation Verification — 2026-11-01, Remaining acceptance checks, Scope and safety, Verdict

### Community 28 - "Authentication Implementation Plan"
Cohesion: 0.25
Nodes (8): Authentication Implementation Plan, Current implementation gate, Environment boundary, Framework-specific implementation note, Implementation evidence — 2026-11-01, Objective, Planned implementation, Security notes

### Community 29 - "Vendrith Chat — Data Lifecycle, Retention, Export & Deletion"
Cohesion: 0.25
Nodes (7): Backup and restore, Current deletion behavior evidenced in Non-Production schema, Data categories, Deletion requirements, Export requirements, Retention policy decisions still required, Vendrith Chat — Data Lifecycle, Retention, Export & Deletion

### Community 30 - "ADR 0003: Shared Supabase Project for Vendrith"
Cohesion: 0.25
Nodes (8): ADR 0003: Shared Supabase Project for Vendrith, Benefits, Consequences, Context, Decision, Required verification before implementation, Risks and controls, Scope and non-goals

### Community 31 - "Vendrith Chat — Deployment & Environment Separation"
Cohesion: 0.25
Nodes (7): Current environment guard, Domain and Auth callbacks, Environment variables, GitHub Actions, Rollback, Vendrith Chat — Deployment & Environment Separation, Vercel deployment

### Community 32 - "Vendrith Chat — Security Baseline"
Cohesion: 0.25
Nodes (8): Authorization, Data protection, Identity and sessions, Input and abuse controls, Minimum security test cases, Operational controls, Production gate, Vendrith Chat — Security Baseline

### Community 33 - "Vendrith Chat"
Cohesion: 0.25
Nodes (8): Architecture and safety, Current status, Development workflow, Key documents, Local development, Product direction, Status vocabulary, Vendrith Chat

### Community 34 - "public.chat_messages"
Cohesion: 0.05
Nodes (32): chat_messages_history_idx, chat_private.is_member(), chat_private.send_message(), public.chat_messages, chat_messages_unread_idx, chat_private.list_unread_counts(), chat_private.mark_conversation_read(), chat_message_reactions_conversation_idx (+24 more)

### Community 35 - "WOV Authentication Contract Recheck — 2026-10-31"
Cohesion: 0.29
Nodes (7): 1. Files inspected, 2. Confirmed identity contract, 3. Integration consequences for Vendrith Chat, 4. Separate WOV issue observed during source review, 5. What is not verified, 6. Verdict, WOV Authentication Contract Recheck — 2026-10-31

### Community 36 - "20261103184107_phase6_group_invites_and_avatars.sql"
Cohesion: 0.05
Nodes (27): chat_private.search_users(), chat_private.upsert_profile(), public.chat_profiles, chat_private.list_blocked_users(), chat_private.list_friend_requests(), chat_private.list_friends(), chat_private.get_conversation_profiles(), chat_private.heartbeat_presence() (+19 more)

### Community 37 - "Phase 8 — Supabase Advisor Snapshot"
Cohesion: 0.33
Nodes (5): Decision, Follow-up remediation — 2026-11-04, Performance advisor, Phase 8 — Supabase Advisor Snapshot, Security advisor

### Community 38 - "Chat Engine — Authenticated Server UI Verification"
Cohesion: 0.40
Nodes (4): Chat Engine — Authenticated Server UI Verification, Remaining acceptance tests, Scope, Verification

### Community 39 - "Realtime Hardening — Verification Record"
Cohesion: 0.40
Nodes (4): Boundaries / remaining work, Realtime Hardening — Verification Record, Scope, Verification

### Community 50 - "public.chat_members"
Cohesion: 0.19
Nodes (18): chat_private.create_direct_conversation(), public.chat_conversations, public.chat_members, chat_private.create_direct_conversation(), chat_private.create_direct_conversation(), public.chat_blocks, chat_private.add_group_member(), chat_private.create_direct_conversation() (+10 more)

### Community 51 - "20261103032402_chat_social_graph_v1.sql"
Cohesion: 0.13
Nodes (14): chat_blocks_blocked_id_idx, chat_friend_requests_one_pending_pair_idx, chat_friend_requests_recipient_pending_idx, chat_friend_requests_sender_pending_idx, chat_friendships_user_high_idx, chat_private.block_user(), chat_private.cancel_friend_request(), chat_private.remove_friend() (+6 more)

### Community 52 - "public.chat_group_reports"
Cohesion: 0.13
Nodes (11): chat_group_moderation_events_conversation_idx, chat_group_reports_queue_idx, chat_group_reports_reporter_idx, chat_private.get_my_group_reports(), chat_private.list_group_reports(), chat_private.resolve_group_report(), chat_private.submit_group_report(), public.chat_group_moderation_events (+3 more)

### Community 53 - "20261103070441_chat_notifications_preferences_v1.sql"
Cohesion: 0.15
Nodes (13): chat_friend_request_notification_after_insert, chat_message_notification_after_insert, chat_notifications_inbox_idx, chat_notifications_unread_idx, chat_private.create_notification(), chat_private.get_notification_preferences(), chat_private.list_notifications(), chat_private.mark_notification_read() (+5 more)

### Community 54 - "browser.ts"
Cohesion: 0.15
Nodes (9): ForgotPasswordPage(), handleSubmit(), defaults, Notification, Preferences, ResetPasswordPage(), handleSubmit(), SessionRecord (+1 more)

### Community 55 - "public"
Cohesion: 0.23
Nodes (9): chat_private.send_message(), public.chat_confirm_attachment(), chat_private.confirm_attachment(), chat_private.upsert_profile(), chat_private.close_group(), chat_private.update_group_metadata(), chat_private.claim_chat_account_deletion_jobs(), chat_private.is_member() (+1 more)

### Community 56 - "20261103183150_phase5_realtime_social_events.sql"
Cohesion: 0.17
Nodes (10): chat_group_member_notification_after_insert, chat_group_report_notification_after_insert, chat_private.notify_group_member_added(), chat_private.notify_group_report_created(), chat_friend_request_response_notification_after_update, chat_friendship_removed_notification_after_delete, chat_group_member_removed_notification_after_delete, chat_group_member_role_notification_after_update (+2 more)

### Community 57 - "community-client.tsx"
Cohesion: 0.14
Nodes (13): BlockedUser, Friend, FriendRequest, GroupConversation, GroupInvitation, GroupMember, GroupReport, ModerationEvent (+5 more)

### Community 58 - "20261104151218_chat_deletion_export_operations_v1.sql"
Cohesion: 0.17
Nodes (6): chat_private.get_conversation_profiles(), public.chat_account_deletion_jobs, chat_account_deletion_jobs_claim_idx, chat_data_export_events_user_created_idx, chat_private.chat_deletion_world_reference_tables(), public.chat_data_export_events

### Community 59 - "20261103045533_chat_group_conversations_v1.sql"
Cohesion: 0.18
Nodes (5): chat_conversations_direct_key_unique_idx, chat_conversations_group_created_idx, chat_private.leave_group(), chat_private.remove_group_member(), chat_private.set_group_member_role()

### Community 60 - "server-chat.tsx"
Cohesion: 0.20
Nodes (8): Attachment, Conversation, ConversationMember, Message, MessagePin, PendingMessage, Reaction, mergeRealtimeMessage()

### Community 61 - "public.chat_attachments"
Cohesion: 0.26
Nodes (6): chat_attachments_conversation_created_idx, chat_attachments_uploader_created_idx, public.chat_attachments, public.chat_confirm_attachment(), public.chat_prepare_attachment(), chat_private.prepare_attachment()

### Community 62 - "realtime-probe/page.tsx"
Cohesion: 0.43
Nodes (5): dynamic, RealtimeProbePage(), RealtimeProbeClient(), start(), stop()

### Community 63 - "chat_private.enforce_rate_limit"
Cohesion: 0.43
Nodes (5): chat_private.enforce_rate_limit(), chat_private.rate_limit_events, chat_private.send_message(), chat_rate_limit_events_lookup_idx, chat_private.enforce_rate_limit()

## Knowledge Gaps
- **2 isolated node(s):** `LOCAL_STORE_KEY`, `MAX_MESSAGE_LENGTH`
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 504 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **22 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `public.chat_members` connect `public.chat_members` to `20261103070327_chat_conversation_archive_v1.sql`, `public.chat_messages`, `chat_private.update_group_metadata`, `20261103184107_phase6_group_invites_and_avatars.sql`, `public.chat_group_reports`, `20261103070441_chat_notifications_preferences_v1.sql`, `public`, `20261103183150_phase5_realtime_social_events.sql`, `20261104151218_chat_deletion_export_operations_v1.sql`, `20261103045533_chat_group_conversations_v1.sql`, `public.chat_attachments`?**
  _High betweenness centrality (0.024) - this node is a cross-community bridge._
- **What connects `LOCAL_STORE_KEY`, `MAX_MESSAGE_LENGTH` to the rest of the system?**
  _2 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `getSupabaseConfig` be split into smaller, more focused modules?**
  _Cohesion score 0.06497175141242938 - nodes in this community are weakly interconnected._
- **Why does `createSupabaseBrowserClient()` connect `createSupabaseBrowserClient` to `getSupabaseConfig`, `chat-preview.tsx`, `CommunityClient`, `browser.ts`, `community-client.tsx`, `server-chat.tsx`, `realtime-probe/page.tsx`?**
  _High betweenness centrality (0.023) - this node is a cross-community bridge._
- **Should `chat-preview.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.09446693657219973 - nodes in this community are weakly interconnected._
- **Why does `public.chat_conversations` connect `public.chat_members` to `chat_private.update_group_metadata`, `public.chat_messages`, `20261103184107_phase6_group_invites_and_avatars.sql`, `public.chat_group_reports`, `20261103070441_chat_notifications_preferences_v1.sql`, `public`, `20261103183150_phase5_realtime_social_events.sql`, `20261103045533_chat_group_conversations_v1.sql`, `public.chat_attachments`?**
  _High betweenness centrality (0.021) - this node is a cross-community bridge._
- **Should `package.json` be split into smaller, more focused modules?**
  _Cohesion score 0.06666666666666667 - nodes in this community are weakly interconnected._
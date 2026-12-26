# Graph report Vendrith Chat (Graphify) dan diagram

- **Diperbarui:** 19 Desember 2026 (menggantikan `graph-report-2026-12-07.md`)
- **Alat:** Graphify (paket PyPI `graphifyy` 0.9.127), perintah `graphify update`. Ekstraksi kode berjalan lokal tanpa LLM, dan tidak ada isi file yang dikirim ke API mana pun.
- **Sumber:** keadaan target, yaitu salinan bersih (tanpa `.git` dan `node_modules`) dari `integration/reconcile-2026-11-06` @ `9b98bb4` ditambah lima perubahan kecil yang sudah di-push tapi belum digabung: `chore/service-role-least-privilege`, `chore/align-attachment-migration-version`, `chore/align-attachment-hardening-regex`, `chore/realtime-community-tables`, dan `fix/group-add-member-via-invitation`. Ini adalah isi `main` kalau semua PR yang menunggu digabung.
- **Cakupan:** 129 file, 46 migrasi SQL, 961 node, 1.449 relasi, 87 komunitas. Tujuh file tidak terklasifikasi (lock file dan sejenisnya).
- **Cara membaca:** diagram di bawah dibuat dari fakta yang diperiksa langsung (katalog database Non-Production, daftar Edge Function, workflow GitHub, kode aplikasi), dengan Graphify sebagai peta pembanding. Graphify memetakan sintaks saja: pemanggilan `rpc("...")` dari TypeScript tidak tersambung ke fungsi SQL-nya, jadi diagram alur dibuat dari pembacaan kode. Laporan ini tidak menguji kebenaran kode. Audit lengkap ada di `docs/audits/AUDIT-2026-12-19.md`.

## Diagram 1: arsitektur

```mermaid
flowchart LR
  U["Pengguna<br/>browser / PWA"] --> V["Vercel: Next.js 15<br/>vendrith-chat.vercel.app"]
  subgraph APP["Aplikasi Next.js"]
    MW["middleware.ts<br/>sesi, gagal tertutup"]
    P1["server-chat.tsx<br/>percakapan dan pesan"]
    P2["community-client.tsx<br/>teman, grup, undangan"]
    P3["notifications, settings/account"]
    P4["login, reset-password, auth/callback"]
  end
  V --> APP
  APP -->|"supabase-js + publishable key"| SB
  subgraph SB["Supabase Non-Production E2E"]
    AUTH["Auth<br/>+ SMTP Gmail"]
    API["PostgREST<br/>RPC chat_*"]
    RT["Realtime<br/>5 tabel chat"]
    ST["Storage<br/>2 bucket privat"]
    EF["Edge Functions<br/>delete-chat-account<br/>export-chat-account<br/>process-chat-account-deletions"]
    DB[("Postgres<br/>public.chat_* + chat_private")]
  end
  API --> DB
  RT --> DB
  EF --> DB
  AUTH --> DB
  GH["GitHub Actions<br/>CI validate + worker tiap 15 menit"] -->|"x-worker-secret"| EF
  GAME["Domain game di database yang sama<br/>220 tabel, 105 fungsi definer<br/>tidak dipakai chat"] -.-> DB
```

## Diagram 2: alur kirim pesan

```mermaid
sequenceDiagram
  participant U as Pengguna
  participant UI as server-chat.tsx
  participant W as public.chat_send_message<br/>(SECURITY INVOKER)
  participant F as chat_private.send_message<br/>(SECURITY DEFINER)
  participant T as chat_messages
  participant R as Realtime
  U->>UI: tekan Kirim (handleSend membuat clientMessageId)
  UI->>W: rpc chat_send_message atau chat_send_message_with_reply
  W->>F: teruskan
  F->>F: login non-anonim, isi 1 sampai 4000, anggota, idempoten, belum ditutup
  Note over F: temuan A-03: cek blokir DM belum ada di sini (draf siap, belum diterapkan)
  F->>F: batas laju 30 per menit, 500 per jam
  F->>T: insert
  T-->>R: peristiwa INSERT
  T->>T: trigger membuat notifikasi
  R-->>U: pesan sampai ke anggota yang berlangganan
```

## Diagram 3: model data inti (kunci asing sudah diverifikasi dari katalog)

```mermaid
erDiagram
  auth_users ||--o{ chat_members : "user_id"
  chat_conversations ||--o{ chat_members : "conversation_id"
  chat_conversations ||--o{ chat_messages : "conversation_id"
  chat_messages ||--o{ chat_message_reactions : "message_id"
  chat_messages ||--o{ chat_message_pins : "message_id"
  chat_messages |o--o{ chat_messages : "reply_to_message_id"
  chat_conversations ||--o{ chat_attachments : "conversation_id"
  auth_users ||--o{ chat_attachments : "uploader_id"
  chat_conversations ||--o{ chat_group_invitations : "conversation_id"
  auth_users ||--o{ chat_group_invitations : "inviter dan invitee"
  chat_conversations ||--o{ chat_group_reports : "conversation_id"
  chat_messages |o--o{ chat_group_reports : "message_id"
  chat_group_reports ||--o{ chat_group_moderation_events : "report_id"
  auth_users ||--o{ chat_friend_requests : "sender dan recipient"
  auth_users ||--o{ chat_friendships : "user_low dan user_high"
  auth_users ||--o{ chat_blocks : "blocker dan blocked"
  auth_users ||--o{ chat_notifications : "user_id"
  chat_conversations ||--o{ chat_notifications : "conversation_id"
  auth_users ||--o| chat_notification_preferences : "user_id"
  auth_users ||--o| chat_presence : "user_id"
```

Tabel tanpa kunci asing ke `auth.users` karena disengaja (riwayat dan penghapusan akun): `chat_profiles`, `chat_account_deletion_jobs`, `chat_data_export_events`, dan kolom `chat_messages.sender_id`.

## Diagram 4: alur rilis dan antrean penggabungan saat ini

```mermaid
flowchart LR
  subgraph KECIL["Lima branch kecil: sudah di-push, belum jadi PR"]
    B1["service-role-least-privilege"]
    B2["align-attachment-migration-version"]
    B3["align-attachment-hardening-regex"]
    B4["realtime-community-tables"]
    B5["group-add-member-via-invitation"]
  end
  subgraph DOK["Lima branch dokumen: dari main, belum jadi PR"]
    D1["migration-history-verification"]
    D2["roadmap-vendrith-chat"]
    D3["graphify-evaluation-notes"]
    D4["graph-report-2026-12-07"]
    D5["audit-2026-12-19"]
  end
  KECIL -->|"PR ke integration"| INT["integration/reconcile-2026-11-06"]
  INT -->|"PR #3: OPEN, CLEAN"| MAIN["main<br/>dilindungi: PR + check validate"]
  DOK -->|"PR ke main"| MAIN
  MAIN --> VP["Vercel production<br/>commit ee32873, 4 November"]
  MIG["Migrasi Non-Production<br/>diterapkan langsung"] -.->|"2 migrasi sudah di database<br/>tapi belum di Git"| DBN[("Supabase Non-Production")]
  CI["check validate<br/>kemungkinan gagal: npm audit (A-02)"] -.-> MAIN
```

---

## Laporan Graphify (dihasilkan otomatis, tidak diedit)

# Graph Report - graph-input2  (2026-12-19)

## Corpus Check
- 129 files · ~69,948 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 7 file(s) not represented in the graph (top: .lock 3, (none) 2, .example 1)

## Summary
- 961 nodes · 1449 edges · 87 communities (59 shown, 28 thin omitted)
- Extraction: 100% EXTRACTED · 0% INFERRED · 0% AMBIGUOUS · INFERRED: 7 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- public.chat_messages
- getSupabaseConfig
- chat-preview.tsx
- anon
- env
- public.chat_members
- 20261103184107_phase6_group_invites_and_avatars.sql
- auth.users
- chat-deletion-worker.yml
- Phase-by-phase findings
- Vendrith Chat — Bolt.new Implementation Handoff
- Vendrith Chat — Implementation Roadmap
- 20261103070441_chat_notifications_preferences_v1.sql
- 20261103032402_chat_social_graph_v1.sql
- createSupabaseBrowserClient
- Chat Engine — Phase 2 implementation checkpoint
- Vendrith Chat integration plan — 2026-11-06
- public.chat_group_reports
- compilerOptions
- CommunityClient
- browser.ts
- package.json
- Vendrith Chat — Non-Production Migration Reconciliation
- community-client.tsx
- Vendrith Chat — Architecture
- Chat Persistence Contract — Draft for Review
- Vendrith Chat — Operations Runbook
- Vendrith Chat — World of Vendrith Identity Integration Contract
- Role sequence
- public.chat_profiles
- 20261103045533_chat_group_conversations_v1.sql
- Repository Baseline Recheck — 2026-10-31
- Decisions
- server-chat.tsx
- Phase 8 implementation verification — 2026-11-04
- ADR 0004: Vendrith Chat Web Stack and Reference Scope
- chat-engine.d.mts
- ADR 0002: Canonical World of Vendrith player identity
- dependencies
- delete-chat-account/index.ts
- export-chat-account/index.ts
- 20261103035600_chat_friend_presence_v1.sql
- 20261103183150_phase5_realtime_social_events.sql
- test-chat-client.tsx
- Foundation Verification — 2026-11-01
- Authentication Implementation Plan
- Vendrith Chat — Data Lifecycle, Retention, Export & Deletion
- ADR 0003: Shared Supabase Project for Vendrith
- Vendrith Chat — Deployment & Environment Separation
- Vendrith Chat — Security Baseline
- Vendrith Chat
- process-chat-account-deletions/index.ts
- realtime-probe/page.tsx
- WOV Authentication Contract Recheck — 2026-10-31
- scripts
- 20261103032544_chat_social_directory_rpcs_v1.sql
- Phase 8 — Supabase Advisor Snapshot
- @playwright/test
- 20261103070830_chat_group_notifications_v1.sql
- public.chat_list_my_sessions
- Chat Engine — Authenticated Server UI Verification
- Realtime Hardening — Verification Record
- imports
- imports
- imports
- chat_private.get_conversation_profiles
- 20261103065811_chat_get_my_profile_rpc_v1.sql
- 20261103070327_chat_conversation_archive_v1.sql
- filter-conversations.d.mts
- realtime-messages.d.mts
- chat_private.pin_message
- LOCAL_STORE_KEY
- MAX_MESSAGE_LENGTH

## God Nodes (most connected - your core abstractions)
1. `public.chat_members` - 49 edges
2. `public.chat_conversations` - 46 edges
3. `createSupabaseBrowserClient()` - 41 edges
4. `public.chat_messages` - 27 edges
5. `public.chat_profiles` - 25 edges
6. `getSupabaseConfig()` - 23 edges
7. `public.chat_blocks` - 21 edges
8. `CommunityClient()` - 20 edges
9. `createSupabaseServerClient()` - 18 edges
10. `public.chat_friendships` - 18 edges

## Surprising Connections (you probably didn't know these)
- `handleSubmit()` --calls--> `createSupabaseBrowserClient()`  [EXTRACTED]
  app/forgot-password/page.tsx → lib/supabase/browser.ts
- `handleSubmit()` --calls--> `createSupabaseBrowserClient()`  [EXTRACTED]
  app/reset-password/page.tsx → lib/supabase/browser.ts
- `handleCreateConversation()` --calls--> `createSupabaseBrowserClient()`  [EXTRACTED]
  app/test-chat/test-chat-client.tsx → lib/supabase/browser.ts
- `GET()` --calls--> `createSupabaseServerClient()`  [EXTRACTED]
  app/auth/callback/route.ts → lib/supabase/server.ts
- `ChatPreview()` --calls--> `createSupabaseBrowserClient()`  [EXTRACTED]
  app/chat-preview.tsx → lib/supabase/browser.ts

## Import Cycles
- None detected.

## Communities (87 total, 28 thin omitted)

### Community 0 - "public.chat_messages"
Cohesion: 0.05
Nodes (32): chat_messages_history_idx, chat_private.send_message(), public.chat_messages, chat_private.send_message(), chat_private.send_message(), chat_messages_unread_idx, chat_private.list_unread_counts(), chat_private.mark_conversation_read() (+24 more)

### Community 1 - "getSupabaseConfig"
Cohesion: 0.08
Nodes (31): ALLOWED_NEXT_PATHS, GET(), dynamic, GET(), safeError(), CommunityPage(), dynamic, metadata (+23 more)

### Community 2 - "chat-preview.tsx"
Cohesion: 0.09
Nodes (26): ChatPreview(), handleDownloadBackup(), handleResetLocalData(), handleSend(), saveMessage(), Conversation, conversations, createStore() (+18 more)

### Community 3 - "anon"
Cohesion: 0.08
Nodes (21): chat_private.enforce_rate_limit(), chat_private.rate_limit_events, chat_rate_limit_events_lookup_idx, chat_private.enforce_rate_limit(), chat_attachments_conversation_created_idx, chat_attachments_uploader_created_idx, public.chat_attachments, public.chat_confirm_attachment() (+13 more)

### Community 4 - "env"
Cohesion: 0.07
Nodes (29): E2E_ACCOUNT_1_EMAIL, E2E_ACCOUNT_1_PASSWORD, E2E_LOCAL_SUPABASE, E2E_SUPABASE_AUTH, NEXT_PUBLIC_ALLOW_LOCAL_SUPABASE_E2E, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, NEXT_PUBLIC_SUPABASE_URL, jobs (+21 more)

### Community 5 - "public.chat_members"
Cohesion: 0.15
Nodes (15): chat_private.create_direct_conversation(), chat_private.is_member(), public.chat_conversations, public.chat_members, chat_private.leave_group(), chat_private.list_group_reports(), chat_private.resolve_group_report(), chat_private.resolve_group_report() (+7 more)

### Community 6 - "20261103184107_phase6_group_invites_and_avatars.sql"
Cohesion: 0.13
Nodes (13): chat_group_invitation_cancel_on_close, chat_group_invitation_cancel_on_friendship_end, chat_group_invitation_cancel_on_inviter_exit, chat_group_invitations_inbox_idx, chat_group_invitations_outbox_idx, chat_group_invitations_pending_unique, chat_private.cancel_group_invitation(), chat_private.cancel_group_invitations_on_close() (+5 more)

### Community 7 - "auth.users"
Cohesion: 0.19
Nodes (14): chat_private.create_direct_conversation(), chat_private.block_user(), chat_private.create_direct_conversation(), chat_private.send_friend_request(), public.chat_blocks, public.chat_friendships, chat_private.add_group_member(), chat_private.create_direct_conversation() (+6 more)

### Community 8 - "chat-deletion-worker.yml"
Cohesion: 0.10
Nodes (20): concurrency, cancel-in-progress, group, CHAT_DELETION_WORKER_SECRET, SUPABASE_URL, jobs, process, name (+12 more)

### Community 9 - "Phase-by-phase findings"
Cohesion: 0.10
Nodes (19): Changes made during this audit, Deferred work / release blockers, Hosted Non-Production follow-up — 2026-11-04, Integration audit follow-up — 2026-11-06, Phase 1 — Foundation, Phase 2 — Chat Engine, Phase 3 — Authentication & Identity, Phase 4 — Backend & Database (+11 more)

### Community 10 - "Vendrith Chat — Bolt.new Implementation Handoff"
Cohesion: 0.10
Nodes (20): 10. Reference documents, 1. Current verified baseline, 2. Product objective, 3. Non-negotiable architecture, 4. Environment safety, 5. Required implementation sequence, 6. Required tests, 7. Definition of done (+12 more)

### Community 11 - "Vendrith Chat — Implementation Roadmap"
Cohesion: 0.10
Nodes (20): Current implementation snapshot, Final deferred verification phase, Implementation update — 2026-11-03, Implementation update — 2026-11-04 (account lifecycle), Implemented in repository / recorded as applied in Non-Production, Integration assembly update — 2026-11-06, Integration verification update — 2026-11-06, Non-negotiable boundaries (+12 more)

### Community 12 - "20261103070441_chat_notifications_preferences_v1.sql"
Cohesion: 0.15
Nodes (13): chat_friend_request_notification_after_insert, chat_message_notification_after_insert, chat_notifications_inbox_idx, chat_notifications_unread_idx, chat_private.create_notification(), chat_private.get_notification_preferences(), chat_private.list_notifications(), chat_private.mark_notification_read() (+5 more)

### Community 13 - "20261103032402_chat_social_graph_v1.sql"
Cohesion: 0.13
Nodes (10): chat_blocks_blocked_id_idx, chat_friend_requests_one_pending_pair_idx, chat_friend_requests_recipient_pending_idx, chat_friend_requests_sender_pending_idx, chat_friendships_user_high_idx, chat_private.cancel_friend_request(), chat_private.remove_friend(), chat_private.respond_friend_request() (+2 more)

### Community 14 - "createSupabaseBrowserClient"
Cohesion: 0.21
Nodes (17): LoginPage(), handleSubmit(), resendConfirmation(), ServerChat(), createConversation(), deleteMessage(), downloadAttachment(), editMessage() (+9 more)

### Community 15 - "Chat Engine — Phase 2 implementation checkpoint"
Cohesion: 0.11
Nodes (18): Backend preparation — non-production Auth foundation, Chat Engine — Phase 2 implementation checkpoint, CI result — authentication UI implementation, Code implementation, Email/password Auth and account recovery implementation — 2026-11-01, Findings before implementation, Follow-up verification — Playwright browser coverage, Implemented (+10 more)

### Community 16 - "Vendrith Chat integration plan — 2026-11-06"
Cohesion: 0.11
Nodes (17): Assembled-tree verification, Branch topology (all compared against `4887bd268da9f0fdd350cfbce70a2ce2d85ff2a1`), Current readiness, Disposable database replay, Dry-run merge results, Exact integration-worktree clean-room rehearsal — 2026-11-06 (latest), Findings and remediation, Focused worktree audit — 2026-11-06 (+9 more)

### Community 17 - "public.chat_group_reports"
Cohesion: 0.15
Nodes (8): chat_group_moderation_events_conversation_idx, chat_group_reports_queue_idx, chat_group_reports_reporter_idx, chat_private.get_my_group_reports(), chat_private.submit_group_report(), public.chat_group_moderation_events, public.chat_group_reports, chat_private.list_group_moderation_events()

### Community 18 - "compilerOptions"
Cohesion: 0.11
Nodes (17): compilerOptions, allowJs, esModuleInterop, incremental, isolatedModules, jsx, lib, module (+9 more)

### Community 19 - "CommunityClient"
Cohesion: 0.21
Nodes (14): CommunityClient(), cancelGroupInvitation(), createGroup(), editGroupMetadata(), inviteGroupMember(), perform(), reportGroupMember(), resolveGroupReport() (+6 more)

### Community 20 - "browser.ts"
Cohesion: 0.15
Nodes (9): ForgotPasswordPage(), handleSubmit(), defaults, Notification, Preferences, ResetPasswordPage(), handleSubmit(), SessionRecord (+1 more)

### Community 21 - "package.json"
Cohesion: 0.16
Nodes (15): devDependencies, @playwright/test@^1.64.1, @types/node@^22.0.0, @types/react@^19.0.0, @types/react-dom@^19.0.0, typescript@^5.9.0, name, overrides (+7 more)

### Community 22 - "Vendrith Chat — Non-Production Migration Reconciliation"
Cohesion: 0.13
Nodes (14): `20261104071443_chat_private_session_list_rpc_hardening_v1.sql`, `20261104151218_chat_deletion_export_operations_v1.sql`, Additional catalog pass — constraints, triggers, and indexes, Additional nine historical sources recovered from local Git history, Catalog evidence collected (read-only), Chat migrations present in the database but missing from this repository, Current status, Disposable clean-database rehearsal — 2026-11-05 (+6 more)

### Community 23 - "community-client.tsx"
Cohesion: 0.14
Nodes (13): BlockedUser, Friend, FriendRequest, GroupConversation, GroupInvitation, GroupMember, GroupReport, ModerationEvent (+5 more)

### Community 24 - "Vendrith Chat — Architecture"
Cohesion: 0.15
Nodes (13): 10. Delivery stages, 11. Implementation-first execution policy, 12. Explicit non-goals, 1. Product boundary, 2. Selected technology, 3. Identity and session contract, 4. Environment boundary, 5. Current backend capabilities (+5 more)

### Community 25 - "Chat Persistence Contract — Draft for Review"
Cohesion: 0.15
Nodes (13): 10. Decisions requested, 1. Purpose and boundary, 2. Local adapter limitations, 3. Identity contract, 4. Proposed send operation, 5. Idempotency and transaction behavior, 6. Ordering and pagination, 7. Authorization and data model constraints (+5 more)

### Community 26 - "Vendrith Chat — Operations Runbook"
Cohesion: 0.15
Nodes (12): Attachment incident, Authentication or session incident, Authorization or privacy incident, Backup and restore readiness, Data loss or corruption, Environment safety, Incident response, Logging and privacy (+4 more)

### Community 27 - "Vendrith Chat — World of Vendrith Identity Integration Contract"
Cohesion: 0.17
Nodes (11): 10. Audit limitations, 1. Audit evidence, 2. Identity authority, 3. Proposed request authentication contract, 4. Browser session and cross-origin behavior, 5. Data ownership boundary, 6. Database and RLS requirements, 7. Environment separation (+3 more)

### Community 28 - "Role sequence"
Cohesion: 0.17
Nodes (11): 1. Roadmap, 2. Auditor, 3. Implementer, 4. QA Tester, 5. Integrator, 6. Verifikator, Completion states, Mandatory task record (+3 more)

### Community 29 - "public.chat_profiles"
Cohesion: 0.20
Nodes (7): chat_private.search_users(), chat_private.upsert_profile(), public.chat_profiles, chat_private.get_conversation_profiles(), chat_private.get_conversation_profiles(), chat_private.upsert_profile(), chat_private.list_friend_avatar_paths()

### Community 30 - "20261103045533_chat_group_conversations_v1.sql"
Cohesion: 0.20
Nodes (4): chat_conversations_direct_key_unique_idx, chat_conversations_group_created_idx, chat_private.remove_group_member(), chat_private.set_group_member_role()

### Community 31 - "Repository Baseline Recheck — 2026-10-31"
Cohesion: 0.18
Nodes (10): 1. Scope and method, 2. CI evidence, 3. Source baseline findings, 4. CI and reproducibility gaps, 5. Security boundary reaffirmed, 6. Recommended next sequence, 7. Verdict, Implemented (+2 more)

### Community 32 - "Decisions"
Cohesion: 0.18
Nodes (11): 1. Separate repository and domain ownership, 2. Canonical player identity, 3. Web application stack, 4. Local-first, isolated development, 5. Server-authoritative security, 6. Dependency-driven delivery, ADR 0001: Vendrith Chat foundation decisions, Consequences (+3 more)

### Community 33 - "server-chat.tsx"
Cohesion: 0.22
Nodes (8): Attachment, Conversation, ConversationMember, Message, MessagePin, PendingMessage, Reaction, mergeRealtimeMessage()

### Community 34 - "Phase 8 implementation verification — 2026-11-04"
Cohesion: 0.20
Nodes (9): Disposable local database validation update — 2026-11-04, Hosted Non-Production migration update — 2026-11-04, Implemented in the audit worktree, Latest hosted function versions, Phase 8 implementation verification — 2026-11-04, Release blockers / follow-up, Scope and safety, Verification results (+1 more)

### Community 35 - "ADR 0004: Vendrith Chat Web Stack and Reference Scope"
Cohesion: 0.20
Nodes (10): ADR 0004: Vendrith Chat Web Stack and Reference Scope, Consequences, Context, Decision, Defer until the direct-message foundation is stable, Explicitly do not copy, Include in the initial product design, Initial MVP scope (+2 more)

### Community 38 - "ADR 0002: Canonical World of Vendrith player identity"
Cohesion: 0.22
Nodes (5): ADR 0002: Canonical World of Vendrith player identity, Consequences, Context, Decision, Deferred

### Community 39 - "dependencies"
Cohesion: 0.22
Nodes (9): dependencies, next@^15.5.0, react@^19.1.0, react-dom@^19.1.0, @supabase/ssr@0.12.7, @supabase/supabase-js@2.118.0, react-dom, @supabase/ssr (+1 more)

### Community 40 - "delete-chat-account/index.ts"
Cohesion: 0.33
Nodes (4): corsHeaders, Json, hasRecentAuthentication(), passwordAuthTimeFromJwt()

### Community 41 - "export-chat-account/index.ts"
Cohesion: 0.25
Nodes (6): allRows(), corsHeaders, EXPORT_COLUMNS, ORDER_COLUMNS, Row, rowsForEither()

### Community 42 - "20261103035600_chat_friend_presence_v1.sql"
Cohesion: 0.31
Nodes (4): chat_private.heartbeat_presence(), chat_private.list_friend_presence(), chat_private.set_presence_privacy(), public.chat_presence

### Community 43 - "20261103183150_phase5_realtime_social_events.sql"
Cohesion: 0.28
Nodes (6): chat_friend_request_response_notification_after_update, chat_friendship_removed_notification_after_delete, chat_group_member_removed_notification_after_delete, chat_group_member_role_notification_after_update, chat_private.notify_friend_request_response(), chat_private.notify_group_member_removed()

### Community 44 - "test-chat-client.tsx"
Cohesion: 0.29
Nodes (7): ChatBackendConsole(), handleCreateConversation(), handleSend(), sendRequest(), ChatConversation, ChatMessage, PendingMessage

### Community 45 - "Foundation Verification — 2026-11-01"
Cohesion: 0.25
Nodes (7): Application verification, CI changes prepared, Dependency and security verification, Foundation Verification — 2026-11-01, Remaining acceptance checks, Scope and safety, Verdict

### Community 46 - "Authentication Implementation Plan"
Cohesion: 0.25
Nodes (8): Authentication Implementation Plan, Current implementation gate, Environment boundary, Framework-specific implementation note, Implementation evidence — 2026-11-01, Objective, Planned implementation, Security notes

### Community 47 - "Vendrith Chat — Data Lifecycle, Retention, Export & Deletion"
Cohesion: 0.25
Nodes (7): Backup and restore, Current deletion behavior evidenced in Non-Production schema, Data categories, Deletion requirements, Export requirements, Retention policy decisions still required, Vendrith Chat — Data Lifecycle, Retention, Export & Deletion

### Community 48 - "ADR 0003: Shared Supabase Project for Vendrith"
Cohesion: 0.25
Nodes (8): ADR 0003: Shared Supabase Project for Vendrith, Benefits, Consequences, Context, Decision, Required verification before implementation, Risks and controls, Scope and non-goals

### Community 49 - "Vendrith Chat — Deployment & Environment Separation"
Cohesion: 0.25
Nodes (7): Current environment guard, Domain and Auth callbacks, Environment variables, GitHub Actions, Rollback, Vendrith Chat — Deployment & Environment Separation, Vercel deployment

### Community 50 - "Vendrith Chat — Security Baseline"
Cohesion: 0.25
Nodes (8): Authorization, Data protection, Identity and sessions, Input and abuse controls, Minimum security test cases, Operational controls, Production gate, Vendrith Chat — Security Baseline

### Community 51 - "Vendrith Chat"
Cohesion: 0.25
Nodes (8): Architecture and safety, Current status, Development workflow, Key documents, Local development, Product direction, Status vocabulary, Vendrith Chat

### Community 52 - "process-chat-account-deletions/index.ts"
Cohesion: 0.29
Nodes (5): corsHeaders, Job, processJob(), removePaths(), StoragePath

### Community 53 - "realtime-probe/page.tsx"
Cohesion: 0.43
Nodes (5): dynamic, RealtimeProbePage(), RealtimeProbeClient(), start(), stop()

### Community 54 - "WOV Authentication Contract Recheck — 2026-10-31"
Cohesion: 0.29
Nodes (7): 1. Files inspected, 2. Confirmed identity contract, 3. Integration consequences for Vendrith Chat, 4. Separate WOV issue observed during source review, 5. What is not verified, 6. Verdict, WOV Authentication Contract Recheck — 2026-10-31

### Community 55 - "scripts"
Cohesion: 0.29
Nodes (7): scripts, build, dev, start, test, test:e2e, typecheck

### Community 56 - "20261103032544_chat_social_directory_rpcs_v1.sql"
Cohesion: 0.29
Nodes (3): chat_private.list_blocked_users(), chat_private.list_friend_requests(), chat_private.list_friends()

### Community 57 - "Phase 8 — Supabase Advisor Snapshot"
Cohesion: 0.33
Nodes (5): Decision, Follow-up remediation — 2026-11-04, Performance advisor, Phase 8 — Supabase Advisor Snapshot, Security advisor

### Community 59 - "20261103070830_chat_group_notifications_v1.sql"
Cohesion: 0.47
Nodes (4): chat_group_member_notification_after_insert, chat_group_report_notification_after_insert, chat_private.notify_group_member_added(), chat_private.notify_group_report_created()

### Community 61 - "Chat Engine — Authenticated Server UI Verification"
Cohesion: 0.40
Nodes (4): Chat Engine — Authenticated Server UI Verification, Remaining acceptance tests, Scope, Verification

### Community 62 - "Realtime Hardening — Verification Record"
Cohesion: 0.40
Nodes (4): Boundaries / remaining work, Realtime Hardening — Verification Record, Scope, Verification

## Knowledge Gaps
- **2 isolated node(s):** `MAX_MESSAGE_LENGTH`, `LOCAL_STORE_KEY`
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 507 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **28 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `public.chat_members` connect `public.chat_members` to `public.chat_messages`, `chat_private.get_conversation_profiles`, `anon`, `20261103070327_chat_conversation_archive_v1.sql`, `20261103184107_phase6_group_invites_and_avatars.sql`, `auth.users`, `20261103183150_phase5_realtime_social_events.sql`, `20261103070441_chat_notifications_preferences_v1.sql`, `public.chat_group_reports`, `20261103070830_chat_group_notifications_v1.sql`, `public.chat_profiles`, `20261103045533_chat_group_conversations_v1.sql`?**
  _High betweenness centrality (0.024) - this node is a cross-community bridge._
- **What connects `MAX_MESSAGE_LENGTH`, `LOCAL_STORE_KEY` to the rest of the system?**
  _2 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `public.chat_messages` be split into smaller, more focused modules?**
  _Cohesion score 0.05370101596516691 - nodes in this community are weakly interconnected._
- **Why does `createSupabaseBrowserClient()` connect `createSupabaseBrowserClient` to `getSupabaseConfig`, `chat-preview.tsx`, `server-chat.tsx`, `test-chat-client.tsx`, `CommunityClient`, `browser.ts`, `realtime-probe/page.tsx`, `community-client.tsx`?**
  _High betweenness centrality (0.022) - this node is a cross-community bridge._
- **Should `getSupabaseConfig` be split into smaller, more focused modules?**
  _Cohesion score 0.07767722473604827 - nodes in this community are weakly interconnected._
- **Why does `public.chat_conversations` connect `public.chat_members` to `public.chat_messages`, `anon`, `20261103184107_phase6_group_invites_and_avatars.sql`, `auth.users`, `chat_private.pin_message`, `20261103183150_phase5_realtime_social_events.sql`, `20261103070441_chat_notifications_preferences_v1.sql`, `public.chat_group_reports`, `20261103070830_chat_group_notifications_v1.sql`, `20261103045533_chat_group_conversations_v1.sql`?**
  _High betweenness centrality (0.021) - this node is a cross-community bridge._
- **Should `chat-preview.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.08902439024390243 - nodes in this community are weakly interconnected._
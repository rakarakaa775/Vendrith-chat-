# WIP: refactor siklus hidup akun ke TypeScript/Deno (diselamatkan dari worktree `account-review`)

**Status:** pekerjaan belum selesai, **belum diterapkan, belum diuji, belum dibandingkan dengan `main`**. Disimpan agar tidak hilang bersama Codespace.
**Diselamatkan:** 28 Desember 2026, saat triase audit A-05 (`docs/audits/AUDIT-2026-12-19.md`).

## Isi

- `_shared/account-lifecycle.ts`, `account-lifecycle.deno.ts`, `account-lifecycle.integration.deno.ts`, `lifecycle-test-support.deno.ts`: versi TypeScript dari modul logika siklus hidup akun beserta tes Deno. `main` memakai `supabase/functions/_shared/account-lifecycle.mjs` dan `tests/account-lifecycle.test.mjs`.
- `tracked-changes-functions-and-tsconfig.patch`: perubahan pada `delete-chat-account`, `export-chat-account`, `process-chat-account-deletions`, dan `tsconfig.json`, dibuat terhadap commit lama di worktree tersebut. Selisihnya terhadap `main` besar (sekitar 200 baris per fungsi), jadi patch ini tidak bisa diterapkan langsung ke `main`.

## Yang belum diketahui

- Apakah refactor ini lebih baru, lebih lama, atau hanya alternatif dari versi `.mjs` di `main`. Perlu dibandingkan manual sebelum diputuskan dipakai atau dibuang.
- Apakah tes Deno-nya lulus. Tidak dijalankan.

## Saran

Tinjau bersama pemilik proyek. Kalau refactor ini ingin dilanjutkan, pecah menjadi PR kecil terhadap `main` saat ini, mulai dari modul bersama dan tesnya.

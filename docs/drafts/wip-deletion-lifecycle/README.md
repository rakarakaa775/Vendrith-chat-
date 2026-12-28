# WIP: pengerasan siklus hidup penghapusan akun (diselamatkan dari worktree `integration`)

**Status:** pekerjaan belum selesai, **belum diterapkan** ke database dan **belum diuji**. Disimpan di sini agar tidak hilang bersama Codespace. Jangan diterapkan apa adanya.
**Diselamatkan:** 28 Desember 2026, saat triase audit A-05 (`docs/audits/AUDIT-2026-12-19.md`).

## Isi

| Berkas | Tujuan |
| --- | --- |
| `20261106073236_anonymize_deleted_moderation_authors.sql` | Membuat `chat_group_reports.reporter_id` dan `chat_group_moderation_events.actor_id` boleh NULL, agar bukti moderasi tetap ada tapi tanpa identitas akun yang dihapus. |
| `20261106084221_recover_stale_chat_deletion_jobs.sql` | Mengganti `chat_private.claim_chat_account_deletion_jobs` agar job yang tersangkut di `processing` (worker crash) bisa diklaim ulang setelah 20 menit, dan menambah indeks pendukung. |
| `process-chat-account-deletions.wip.patch` | Perubahan Edge Function: mengosongkan `reporter_id` dan `actor_id` milik pengguna yang dihapus. Dibuat terhadap versi lama, jadi perlu diterapkan ulang manual pada versi `main`. |
| `tests/account_deletion_worker_recovery.test.sql` | Tes SQL untuk pemulihan job. |
| `tests/moderation_anonymization.test.sql` | Tes SQL untuk anonimisasi. |
| `tests/moderation-anonymization.test.mjs` | Tes Node untuk anonimisasi. |

## Kenapa penting (diperiksa pada database Non-Production, 28 Desember 2026)

- **Job tersangkut tidak pernah diklaim ulang.** Fungsi klaim yang aktif hanya mengambil job berstatus `queued` atau `failed`. Job berstatus `processing` yang ditinggal worker yang crash tidak akan diproses lagi. Saat ini tidak ada job tersangkut (0), jadi risikonya belum terjadi.
- **UUID akun yang dihapus tetap tersimpan.** Kolom `reporter_id` dan `actor_id` masih `NOT NULL` dan tidak punya kunci asing, sehingga nilainya tetap ada setelah akun dihapus.

## Konflik yang harus diselesaikan sebelum diterapkan

1. **Urutan versi dengan migrasi izin minimal.** Migrasi `20261110071111_chat_service_role_least_privilege_v1` sudah ada di database dan mencabut semua izin `service_role` pada tabel chat, lalu hanya memberi kembali SELECT pada `chat_group_reports` dan `chat_group_moderation_events`. Migrasi anonimisasi di sini bernomor lebih lama (`20261106...`), sehingga pada replay dari nol grant `update (reporter_id)` dan `update (actor_id)` miliknya akan dicabut lagi. Solusi: terbitkan migrasi baru dengan versi setelah `20261118063256`, bukan memakai nomor lama.
2. **Edge Function dan migrasi harus dirilis bersamaan.** Tanpa migrasi, `update ... set reporter_id = null` gagal karena kolom NOT NULL dan `service_role` tidak punya izin UPDATE.
3. **Daftar tabel yang boleh di-UPDATE `service_role`** harus diperbarui di migrasi izin minimal berikutnya (hanya dua kolom itu).
4. Tes SQL ini belum terhubung ke CI. `main` belum punya direktori `supabase/tests`, jadi menjalankannya perlu langkah CI baru (lihat temuan M-01).

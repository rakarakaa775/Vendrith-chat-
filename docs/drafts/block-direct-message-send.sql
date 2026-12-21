-- DRAFT: BELUM DITERAPKAN. Jangan dijalankan tanpa persetujuan.
-- Target: hanya proyek Non-Production E2E (npvlokuszipgwrdipeoi).
-- Keputusan: pilihan A. Pesan di percakapan LANGSUNG ditolak dengan 'direct_message_blocked'
--            bila salah satu pihak memblokir yang lain (dua arah). Grup tidak terpengaruh.
-- Dasar: audit 19 Desember 2026, temuan A-03 (docs/audits/AUDIT-2026-12-19.md).
--
-- Perubahan: hanya chat_private.send_message. send_message_with_reply memanggil send_message,
-- jadi jalur balasan ikut terlindungi. `create or replace` mempertahankan ACL yang ada.
-- Pemeriksaan ditaruh setelah balasan idempoten dan pemeriksaan "conversation_closed",
-- sebelum batas laju, dan memakai kunci advisory pasangan yang sama dengan chat_private.block_user.
--
-- Hasil uji (dijalankan di dalam transaksi yang di-rollback, versi aktif tidak berubah):
--   1. tanpa blokir, A mengirim            -> OK
--   2. B memblokir A, A mengirim           -> direct_message_blocked
--   3. B (pemblokir) mengirim              -> direct_message_blocked
--   4. blokir dihapus, A mengirim          -> OK
--   5. grup dengan blokir antar anggota    -> OK
--
-- Catatan UI: aplikasi menampilkan pesan error mentah dari server (app/server-chat.tsx).
-- Pertimbangkan pemetaan teks yang ramah untuk 'direct_message_blocked'.
-- Tindak lanjut yang belum dikerjakan: edit pesan, reaksi, dan notifikasi bagi yang memblokir.
-- Pastikan send_message tidak diubah migrasi lain sebelum menerapkan ini
-- (versi aktif: 20261103072103_chat_restore_send_message_rate_limits_v1).

create or replace function chat_private.send_message(p_conversation_id uuid, p_client_message_id uuid, p_body text)
returns public.chat_messages
language plpgsql
security definer
set search_path to ''
as $function$
declare
  v_user_id uuid := (select auth.uid());
  v_body text := btrim(coalesce(p_body, ''));
  v_message public.chat_messages;
  v_kind text;
  v_other_user_id uuid;
begin
  if v_user_id is null or coalesce((select auth.jwt()->>'is_anonymous'), 'false') = 'true' then
    raise exception using errcode = '28000', message = 'authenticated_player_required';
  end if;
  if p_client_message_id is null or char_length(v_body) = 0 or char_length(v_body) > 4000 then
    raise exception using errcode = '22023', message = 'invalid_message_payload';
  end if;
  if not chat_private.is_member(p_conversation_id) then
    raise exception using errcode = '42501', message = 'conversation_membership_required';
  end if;

  select message.* into v_message
  from public.chat_messages message
  where message.conversation_id = p_conversation_id
    and message.sender_id = v_user_id
    and message.client_message_id = p_client_message_id;
  if found then
    if v_message.body is distinct from v_body then
      raise exception using errcode = '23505', message = 'idempotency_key_reused_with_different_payload';
    end if;
    return v_message;
  end if;

  if exists (select 1 from public.chat_conversations where id = p_conversation_id and closed_at is not null) then
    raise exception using errcode = '55000', message = 'conversation_closed';
  end if;

  select conversation.kind into v_kind
  from public.chat_conversations conversation
  where conversation.id = p_conversation_id;
  if v_kind = 'direct' then
    select other_member.user_id into v_other_user_id
    from public.chat_members other_member
    where other_member.conversation_id = p_conversation_id
      and other_member.user_id <> v_user_id
    limit 1;
    if v_other_user_id is not null then
      perform pg_catalog.pg_advisory_xact_lock(
        pg_catalog.hashtextextended(least(v_user_id, v_other_user_id)::text || ':' || greatest(v_user_id, v_other_user_id)::text, 0)
      );
      if exists (
        select 1
        from public.chat_blocks block_row
        where (block_row.blocker_id = v_user_id and block_row.blocked_id = v_other_user_id)
           or (block_row.blocker_id = v_other_user_id and block_row.blocked_id = v_user_id)
      ) then
        raise exception using errcode = '42501', message = 'direct_message_blocked';
      end if;
    end if;
  end if;

  perform chat_private.enforce_rate_limit('send_message_minute', 30, 60);
  perform chat_private.enforce_rate_limit('send_message_hour', 500, 3600);

  insert into public.chat_messages (conversation_id, sender_id, client_message_id, body)
  values (p_conversation_id, v_user_id, p_client_message_id, v_body)
  on conflict (conversation_id, sender_id, client_message_id) do nothing;

  select message.* into v_message
  from public.chat_messages message
  where message.conversation_id = p_conversation_id
    and message.sender_id = v_user_id
    and message.client_message_id = p_client_message_id;
  if v_message.body is distinct from v_body then
    raise exception using errcode = '23505', message = 'idempotency_key_reused_with_different_payload';
  end if;
  return v_message;
end;
$function$;

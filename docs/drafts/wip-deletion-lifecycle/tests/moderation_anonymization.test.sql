begin;

select plan(12);

select ok(
  (select is_nullable = 'YES'
   from information_schema.columns
   where table_schema = 'public'
     and table_name = 'chat_group_reports'
     and column_name = 'reporter_id'),
  'deleted report authors can be represented by a null tombstone'
);

select ok(
  (select is_nullable = 'YES'
   from information_schema.columns
   where table_schema = 'public'
     and table_name = 'chat_group_moderation_events'
     and column_name = 'actor_id'),
  'deleted moderator authors can be represented by a null tombstone'
);

select ok(
  has_column_privilege('service_role', 'public.chat_group_reports', 'reporter_id', 'UPDATE'),
  'service_role can update the report author column'
);

select ok(
  has_column_privilege('service_role', 'public.chat_group_moderation_events', 'actor_id', 'UPDATE'),
  'service_role can update the moderation actor column'
);

select ok(
  not has_table_privilege('service_role', 'public.chat_group_reports', 'UPDATE'),
  'service_role has no broad UPDATE grant on group reports'
);

select ok(
  not has_table_privilege('service_role', 'public.chat_group_moderation_events', 'UPDATE'),
  'service_role has no broad UPDATE grant on moderation events'
);

-- Disposable rows exercise the exact column-scoped updates used by the worker.
insert into public.chat_conversations (id, kind, created_by, title)
values (
  '00000000-0000-4000-8000-000000000101',
  'group',
  '00000000-0000-4000-8000-000000000103',
  'Anonymization regression fixture'
);

insert into public.chat_group_reports (
  id, conversation_id, reporter_id, reported_user_id, category, details
) values (
  '00000000-0000-4000-8000-000000000102',
  '00000000-0000-4000-8000-000000000101',
  '00000000-0000-4000-8000-000000000103',
  '00000000-0000-4000-8000-000000000104',
  'other',
  'Preserve this report evidence'
);

insert into public.chat_group_moderation_events (
  id, conversation_id, actor_id, report_id, target_user_id, action, note
) values
  (
    '00000000-0000-4000-8000-000000000105',
    '00000000-0000-4000-8000-000000000101',
    '00000000-0000-4000-8000-000000000103',
    '00000000-0000-4000-8000-000000000102',
    '00000000-0000-4000-8000-000000000104',
    'report_dismissed',
    'Preserve this authored audit event'
  ),
  (
    '00000000-0000-4000-8000-000000000106',
    '00000000-0000-4000-8000-000000000101',
    '00000000-0000-4000-8000-000000000104',
    '00000000-0000-4000-8000-000000000102',
    '00000000-0000-4000-8000-000000000104',
    'report_dismissed',
    'Preserve another moderator identity'
  );

set local role service_role;

update public.chat_group_reports
set reporter_id = null
where reporter_id = '00000000-0000-4000-8000-000000000103';

update public.chat_group_moderation_events
set actor_id = null
where actor_id = '00000000-0000-4000-8000-000000000103';

reset role;

select is(
  (select count(*)::integer from public.chat_group_reports
   where id = '00000000-0000-4000-8000-000000000102'),
  1,
  'authored report evidence remains after anonymization'
);

select is(
  (select reporter_id::text from public.chat_group_reports
   where id = '00000000-0000-4000-8000-000000000102'),
  null,
  'deleted report author identity is cleared'
);

select is(
  (select count(*)::integer from public.chat_group_moderation_events
   where id = '00000000-0000-4000-8000-000000000105'),
  1,
  'authored moderation event remains after anonymization'
);

select is(
  (select actor_id::text from public.chat_group_moderation_events
   where id = '00000000-0000-4000-8000-000000000105'),
  null,
  'deleted moderator identity is cleared'
);

select is(
  (select actor_id::text from public.chat_group_moderation_events
   where id = '00000000-0000-4000-8000-000000000106'),
  '00000000-0000-4000-8000-000000000104',
  'unrelated moderator identity is preserved'
);

select is(
  (select note from public.chat_group_moderation_events
   where id = '00000000-0000-4000-8000-000000000105'),
  'Preserve this authored audit event',
  'moderation audit details remain intact'
);

select * from finish();

rollback;

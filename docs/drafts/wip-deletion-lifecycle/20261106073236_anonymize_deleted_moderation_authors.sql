-- Preserve moderation evidence while removing direct links to deleted Auth identities.
begin;

alter table public.chat_group_reports
  alter column reporter_id drop not null;

alter table public.chat_group_moderation_events
  alter column actor_id drop not null;

comment on column public.chat_group_reports.reporter_id is
  'Null when the reporting account is deleted; non-null values are opaque Auth identity keys.';

comment on column public.chat_group_moderation_events.actor_id is
  'Null when the moderator account is deleted; non-null values are opaque Auth identity keys.';

-- The trusted deletion worker may clear only the author identity columns.
grant update (reporter_id) on table public.chat_group_reports to service_role;
grant update (actor_id) on table public.chat_group_moderation_events to service_role;

commit;

begin;

select plan(6);

insert into public.chat_account_deletion_jobs (
  user_id, status, attempts, requested_at, updated_at, next_attempt_at, locked_at, locked_by
) values
  (
    '00000000-0000-4000-8000-000000000201', 'processing', 2,
    now() - interval '1 hour', now() - interval '30 minutes', now() - interval '1 hour',
    now() - interval '21 minutes', gen_random_uuid()
  ),
  (
    '00000000-0000-4000-8000-000000000202', 'processing', 8,
    now() - interval '1 hour', now() - interval '30 minutes', now() - interval '1 hour',
    now() - interval '21 minutes', gen_random_uuid()
  );

set local role service_role;

select is(
  (select attempts from public.chat_claim_account_deletion_jobs(10)
   where user_id = '00000000-0000-4000-8000-000000000201'),
  3,
  'expired processing job is reclaimed and its attempt count increments'
);

reset role;

select is(
  (select status from public.chat_account_deletion_jobs
   where user_id = '00000000-0000-4000-8000-000000000201'),
  'processing',
  'reclaimed job remains in processing state'
);

select ok(
  (select locked_at > now() - interval '1 minute'
   from public.chat_account_deletion_jobs
   where user_id = '00000000-0000-4000-8000-000000000201'),
  'reclaimed job receives a fresh worker lease'
);

select is(
  (select status from public.chat_account_deletion_jobs
   where user_id = '00000000-0000-4000-8000-000000000202'),
  'failed',
  'expired processing job at retry limit becomes terminally failed'
);

select is(
  (select last_error from public.chat_account_deletion_jobs
   where user_id = '00000000-0000-4000-8000-000000000202'),
  'retry_limit_exhausted:worker_lease_expired',
  'terminal lease failure records a safe diagnostic category'
);

select is(
  (select locked_at from public.chat_account_deletion_jobs
   where user_id = '00000000-0000-4000-8000-000000000202'),
  null::timestamptz,
  'terminal job releases its worker lease'
);

select * from finish();

rollback;

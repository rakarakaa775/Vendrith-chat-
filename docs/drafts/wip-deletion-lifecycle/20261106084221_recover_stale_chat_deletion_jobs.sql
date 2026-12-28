-- Recover deletion jobs abandoned by a worker after its 20-minute lease expires.
-- A crashed worker leaves the row in `processing`; it must be reclaimable or
-- the account deletion request can remain stuck forever.

-- Index the lease-expiry path separately; the existing queue index only covers queued/failed jobs.
create index if not exists chat_account_deletion_jobs_stale_processing_idx
  on public.chat_account_deletion_jobs (locked_at, requested_at)
  where status = 'processing';

create or replace function chat_private.claim_chat_account_deletion_jobs(p_limit integer default 10)
returns table(user_id uuid, attempts integer)
language plpgsql
security definer
set search_path = ''
as $$
begin
  -- A crashed worker on the final permitted attempt must become visibly terminal
  -- instead of leaving an unclaimable `processing` row forever.
  update public.chat_account_deletion_jobs job
  set status = 'failed',
      last_error = 'retry_limit_exhausted:worker_lease_expired',
      locked_at = null,
      locked_by = null,
      updated_at = now()
  where job.status = 'processing'
    and job.attempts >= 8
    and (job.locked_at is null or job.locked_at < now() - interval '20 minutes');

  return query
  with candidates as (
    select job.user_id
    from public.chat_account_deletion_jobs job
    where (
      (job.status in ('queued', 'failed') and job.next_attempt_at <= now())
      or (
        job.status = 'processing'
        and (job.locked_at is null or job.locked_at < now() - interval '20 minutes')
      )
    )
      and job.attempts < 8
    order by job.next_attempt_at, job.requested_at
    for update skip locked
    limit greatest(1, least(coalesce(p_limit, 10), 25))
  )
  update public.chat_account_deletion_jobs job
  set status = 'processing',
      attempts = job.attempts + 1,
      locked_at = now(),
      locked_by = gen_random_uuid(),
      updated_at = now(),
      last_error = null
  from candidates
  where job.user_id = candidates.user_id
  returning job.user_id, job.attempts;
end;
$$;

revoke all on function chat_private.claim_chat_account_deletion_jobs(integer) from public, anon, authenticated;
grant execute on function chat_private.claim_chat_account_deletion_jobs(integer) to service_role;
revoke all on function public.chat_claim_account_deletion_jobs(integer) from public, anon, authenticated;
grant execute on function public.chat_claim_account_deletion_jobs(integer) to service_role;

comment on function chat_private.claim_chat_account_deletion_jobs(integer) is
  'Atomically claims queued/retryable jobs and reclaims processing jobs whose worker lease expired; terminally fails expired jobs at the retry limit.';

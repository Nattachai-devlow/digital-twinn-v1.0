-- Keep audit_logs for only 7 minutes; alert_logs keep 1 day.
create or replace function public.prune_iot_logs()
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  delete from public.alert_logs
   where created_at < now() - interval '1 day';

  delete from public.audit_logs
   where created_at < now() - interval '7 minutes';
end;
$$;

revoke all on function public.prune_iot_logs() from public;

-- Prune old audit rows immediately after new rows are inserted.
create or replace function public.prune_old_audit_logs()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  delete from public.audit_logs
   where created_at < now() - interval '7 minutes';
  return null;
end;
$$;

revoke all on function public.prune_old_audit_logs() from public;

drop trigger if exists trg_prune_old_audit_logs on public.audit_logs;
create trigger trg_prune_old_audit_logs
  after insert on public.audit_logs
  for each statement
  execute function public.prune_old_audit_logs();

-- Remove the previous schedule if this migration is re-run.
select cron.unschedule(jobid)
  from cron.job
 where jobname = 'prune-iot-logs';

-- Run once per minute so stale audit rows never exceed 7 minutes by much.
select cron.schedule(
  'prune-iot-logs',
  '* * * * *',
  $$select public.prune_iot_logs();$$
);

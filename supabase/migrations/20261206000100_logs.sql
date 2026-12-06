create extension if not exists pg_cron;

create table if not exists public.alert_logs (
  id text primary key,
  created_at timestamptz not null default now(),
  time text,
  time_sec text,
  log_date text,
  full_time text,
  level text not null default 'info',
  category text,
  room_id text,
  device text,
  message text,
  detail text,
  reading text,
  custom_pos jsonb,
  total bigint,
  source text default 'threshold',
  acknowledged boolean not null default false,
  acknowledged_at timestamptz
);

create index if not exists alert_logs_created_at_idx
  on public.alert_logs (created_at desc);

create index if not exists alert_logs_unack_idx
  on public.alert_logs (created_at desc)
  where level = 'alert' and acknowledged = false;

create table if not exists public.audit_logs (
  id text primary key,
  created_at timestamptz not null default now(),
  ts bigint,
  seq bigint,
  time text,
  log_date text,
  direction text not null,
  event text not null,
  topic text,
  payload text,
  truncated boolean not null default false,
  qos integer,
  retained boolean not null default false,
  size integer,
  level text,
  category text,
  note text
);

create index if not exists audit_logs_created_at_idx
  on public.audit_logs (created_at desc);

create index if not exists audit_logs_direction_idx
  on public.audit_logs (direction, created_at desc);

alter table public.alert_logs enable row level security;
alter table public.audit_logs enable row level security;

drop policy if exists "dashboard read alert logs" on public.alert_logs;
create policy "dashboard read alert logs"
  on public.alert_logs for select
  to anon, authenticated
  using (true);

drop policy if exists "dashboard insert alert logs" on public.alert_logs;
create policy "dashboard insert alert logs"
  on public.alert_logs for insert
  to anon, authenticated
  with check (true);

drop policy if exists "dashboard update alert logs" on public.alert_logs;
create policy "dashboard update alert logs"
  on public.alert_logs for update
  to anon, authenticated
  using (true)
  with check (true);

drop policy if exists "dashboard delete alert logs" on public.alert_logs;
create policy "dashboard delete alert logs"
  on public.alert_logs for delete
  to anon, authenticated
  using (true);

drop policy if exists "dashboard read audit logs" on public.audit_logs;
create policy "dashboard read audit logs"
  on public.audit_logs for select
  to anon, authenticated
  using (true);

drop policy if exists "dashboard insert audit logs" on public.audit_logs;
create policy "dashboard insert audit logs"
  on public.audit_logs for insert
  to anon, authenticated
  with check (true);

drop policy if exists "dashboard delete audit logs" on public.audit_logs;
create policy "dashboard delete audit logs"
  on public.audit_logs for delete
  to anon, authenticated
  using (true);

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
   where created_at < now() - interval '1 day';
end;
$$;

revoke all on function public.prune_iot_logs() from public;

-- Remove the previous schedule if this migration is re-run.
select cron.unschedule(jobid)
  from cron.job
 where jobname = 'prune-iot-logs';

-- Delete rows older than one day every 10 minutes.
select cron.schedule(
  'prune-iot-logs',
  '*/10 * * * *',
  $$select public.prune_iot_logs();$$
);

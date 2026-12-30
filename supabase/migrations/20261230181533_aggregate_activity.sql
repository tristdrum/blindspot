-- One SAST day per row. Filter route = 'all' for each event total and
-- source = 'all' for the deduplicated total across campaigns. Only pages
-- have route breakdowns. Browser counts are never additive across buckets.
create table public.activity_daily (
  day date not null,
  source text not null,
  event text not null,
  route text not null,
  events integer not null check (events > 0),
  browsers integer not null check (browsers between 1 and events),
  primary key (day, source, event, route)
);

-- No raw UUID, account, recipient, page, source, event or timestamp in
-- deduplication state. Each digest belongs to exactly one reporting bucket.
create schema activity_private;
revoke all on schema activity_private from public, anon, authenticated;
grant usage on schema activity_private to service_role;
create table activity_private.seen (
  day date not null,
  digest bytea not null,
  primary key (day, digest)
);
create table activity_private.budget (
  singleton boolean primary key default true check (singleton),
  minute_start timestamptz not null,
  minute_count integer not null,
  day_start date not null,
  day_count integer not null
);

alter table public.activity_daily enable row level security;
alter table activity_private.seen enable row level security;
alter table activity_private.budget enable row level security;
revoke all on public.activity_daily, activity_private.seen, activity_private.budget
  from public, anon, authenticated, service_role;
grant select, insert, update on public.activity_daily, activity_private.budget to service_role;
grant insert on activity_private.seen to service_role;

create function public.record_activity(p_event text, p_source text, p_route text, p_token text)
returns boolean language plpgsql security invoker set search_path = '' as $$
declare
  minute_now timestamptz := date_trunc('minute', now());
  today date := (now() at time zone 'Africa/Johannesburg')::date;
  bucket_source text;
  bucket_route text;
begin
  if p_event is null or p_event not in ('page', 'signup_requested', 'dashboard', 'link_copied', 'feedback_sent')
    or p_source is null or p_source !~ '^(wa-0[1-8]|slack-all|slack-marketing|direct)$'
    or p_route is null
    or (p_source <> 'direct' and (p_event = 'feedback_sent' or p_route in ('love', 'other')))
    or (p_event = 'page' and p_route not in ('home', 'auth', 'about', 'truth', 'reset', 'love', 'other'))
    or (p_event <> 'page' and p_route <> 'all')
    or p_token is null or p_token !~ '^[A-Za-z0-9+/]{43}=$'
  then return false; end if;

  -- Bound total writes without tracking IPs. Reserve and count in the
  -- same transaction so a failure cannot leave partial totals.
  insert into activity_private.budget as b (minute_start, minute_count, day_start, day_count)
    values (minute_now, 1, today, 1)
  on conflict (singleton) do update set
    minute_start = minute_now,
    minute_count = case when b.minute_start = minute_now then b.minute_count + 1 else 1 end,
    day_start = today,
    day_count = case when b.day_start = today then b.day_count + 1 else 1 end
  where b.minute_start <= minute_now
    and (b.minute_start < minute_now or b.minute_count < 600)
    and (b.day_start < today or b.day_count < 50000);
  if not found then return false; end if;

  foreach bucket_source in array array['all', p_source] loop
    for bucket_route in select 'all' union all select p_route where p_event = 'page' loop
      insert into activity_private.seen (day, digest)
        values (today, sha256(convert_to(concat_ws(':', today - date '2000-01-01',
          bucket_source, p_event, bucket_route, p_token), 'UTF8')))
      on conflict do nothing;

      -- FOUND is true only for the first hit in this bucket today.
      insert into public.activity_daily as a (day, source, event, route, events, browsers)
        values (today, bucket_source, p_event, bucket_route, 1, 1)
      on conflict (day, source, event, route) do update set
        events = a.events + 1, browsers = a.browsers + found::integer;
    end loop;
  end loop;
  return true;
end;
$$;
revoke all on function public.record_activity(text, text, text, text) from public, anon, authenticated;
grant execute on function public.record_activity(text, text, text, text) to service_role;

-- Normally removes the previous day's digests at 00:05 SAST. Retry hourly.
select cron.schedule('purge-activity-dedupe', '5 * * * *',
  $$delete from activity_private.seen where day < (now() at time zone 'Africa/Johannesburg')::date$$);
notify pgrst, 'reload schema';

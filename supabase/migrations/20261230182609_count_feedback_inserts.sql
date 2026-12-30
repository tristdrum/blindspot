-- Count only successful inserts from this release forward. No links to
-- browser activity, feedback rows or recipients, even for delayed delivery.
create table activity_private.feedback_daily (
  day date primary key,
  submissions bigint not null check (submissions > 0)
);
alter table activity_private.feedback_daily enable row level security;
revoke all on activity_private.feedback_daily from public, anon, authenticated, service_role;
grant select, insert, update on activity_private.feedback_daily to service_role;

create function activity_private.count_feedback_insert()
returns trigger language plpgsql security invoker
set search_path = '' set lock_timeout = '100ms' as $$
begin
  insert into activity_private.feedback_daily as f (day, submissions)
    values ((statement_timestamp() at time zone 'Africa/Johannesburg')::date, 1)
  on conflict (day) do update set submissions = f.submissions + 1;
  return null;
exception when others then
  -- A missing count is preferable to a failed submission. Never log the row.
  return null;
end;
$$;
revoke all on function activity_private.count_feedback_insert() from public, anon, authenticated;
grant execute on function activity_private.count_feedback_insert() to service_role;

-- AFTER INSERT skips the submission handler's ON CONFLICT DO NOTHING retries.
create trigger count_feedback_insert after insert on public.feedback
  for each row execute function activity_private.count_feedback_insert();

-- Keep the browser RPC allowlist aligned with the Edge Function. Reject
-- deprecated events and routes before reserving budget or storing a digest.
create or replace function public.record_activity(p_event text, p_source text, p_route text, p_token text)
returns boolean language plpgsql security invoker set search_path = '' as $$
declare
  minute_now timestamptz := date_trunc('minute', now());
  today date := (now() at time zone 'Africa/Johannesburg')::date;
  bucket_source text;
  bucket_route text;
begin
  if p_event is null or p_event not in ('page', 'signup_requested', 'dashboard', 'link_copied')
    or p_source is null or p_source !~ '^(wa-0[1-8]|slack-all|slack-marketing|direct)$'
    or p_route is null
    or (p_source <> 'direct' and p_route = 'other')
    or (p_event = 'page' and p_route not in ('home', 'auth', 'about', 'truth', 'reset', 'other'))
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
notify pgrst, 'reload schema';

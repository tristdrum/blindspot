-- The scheduler is the only caller. Keep credentials out of cron command
-- history, public view definitions and migrations. Provision the matching
-- DIGEST_CRON_SECRET in the edge environment before enabling the schedule.
do $$
begin
  if not exists (select 1 from vault.secrets where name = 'blindspot_digest_cron') then
    perform vault.create_secret(encode(extensions.gen_random_bytes(32), 'hex'), 'blindspot_digest_cron');
  end if;
end;
$$;

create or replace function public.trigger_email_digest_manually(p_hour integer default null)
returns bigint
language plpgsql
security invoker
set search_path = ''
as $$
declare
  digest_secret text;
begin
  select decrypted_secret into strict digest_secret from vault.decrypted_secrets
    where name = 'blindspot_digest_cron';
  return net.http_post(
    url := 'https://qhporcxkujdqindxevyn.supabase.co/functions/v1/send-feedback-digest',
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-digest-secret', digest_secret),
    body := '{}'::jsonb, timeout_milliseconds := 30000
  );
end;
$$;

revoke execute on function public.trigger_email_digest_manually(integer) from public, anon, authenticated;
revoke execute on function public.get_users_for_email_digest(integer) from public, anon, authenticated;
revoke execute on function public.mark_feedback_emails_sent(uuid, uuid[], public.email_status) from public, anon, authenticated;
grant execute on function public.mark_feedback_emails_sent(uuid, uuid[], public.email_status) to service_role;
revoke all on public.email_digest_cron_history, public.email_digest_cron_status from public, anon, authenticated;

select cron.schedule('send-feedback-email-digests', '0 * * * *',
  'select public.trigger_email_digest_manually();');

-- Only aggregate counters. No sender IDs, IPs, or message content.
create table public.feedback_review_budget (
  singleton boolean primary key default true check (singleton),
  minute_start timestamptz not null,
  minute_count integer not null,
  day_start date not null,
  day_count integer not null
);
alter table public.feedback_review_budget enable row level security;
revoke all on public.feedback_review_budget from public, anon, authenticated;
grant select, insert, update on public.feedback_review_budget to service_role;

create function public.reserve_feedback_review(recipient uuid)
returns boolean language plpgsql security invoker set search_path = '' as $$
declare
  minute_now timestamptz := date_trunc('minute', now());
  today date := (now() at time zone 'UTC')::date;
begin
  if public.get_user_nickname(recipient) is null then return false; end if;
  insert into public.feedback_review_budget as b (minute_start, minute_count, day_start, day_count)
    values (minute_now, 1, today, 1)
  on conflict (singleton) do update set
    minute_start = minute_now,
    minute_count = case when b.minute_start = minute_now then b.minute_count + 1 else 1 end,
    day_start = today,
    day_count = case when b.day_start = today then b.day_count + 1 else 1 end
  where (b.minute_start <> minute_now or b.minute_count < 30)
    and (b.day_start <> today or b.day_count < 1000);
  return found;
end;
$$;
revoke execute on function public.reserve_feedback_review(uuid) from public, anon, authenticated;
grant execute on function public.reserve_feedback_review(uuid) to service_role;
notify pgrst, 'reload schema';

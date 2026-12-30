-- Run from an authorised Postgres session. No account details or feedback text.
-- Eight complete days plus today. A calendar day starts at midnight SAST.
with bounds as (
  select (now() at time zone 'Africa/Johannesburg')::date as today
), dates as (
  select today - n as day from bounds cross join generate_series(0,8) n
), totals as (
  select day, source,
    max(browsers) filter (where event = 'page') as visitors,
    max(events) filter (where event = 'page') as pageviews,
    max(events) filter (where event = 'signup_requested') as signup_requests,
    max(browsers) filter (where event = 'dashboard') as dashboard_browsers,
    max(browsers) filter (where event = 'link_copied') as link_copiers,
    max(events) filter (where event = 'feedback_sent') as successful_shares
  from public.activity_daily
  where route = 'all' and day >= (select today - 8 from bounds)
  group by day, source
), accounts as (
  select (created_at at time zone 'Africa/Johannesburg')::date as day,
    count(*) as new_accounts, count(email_confirmed_at) as now_confirmed
  from auth.users
  where created_at >= ((select today - 8 from bounds)::timestamp at time zone 'Africa/Johannesburg')
  group by 1
), confirmations as (
  select (email_confirmed_at at time zone 'Africa/Johannesburg')::date as day,
    count(*) as confirmations
  from auth.users
  where email_confirmed_at >= ((select today - 8 from bounds)::timestamp at time zone 'Africa/Johannesburg')
  group by 1
)
select d.day, d.day=(select today from bounds) as partial_day,
  coalesce(t.visitors,0) as visitors, coalesce(t.pageviews,0) as pageviews,
  coalesce(t.signup_requests,0) as signup_requests,
  coalesce(a.new_accounts,0) as new_accounts, coalesce(a.now_confirmed,0) as now_confirmed,
  coalesce(c.confirmations,0) as confirmations,
  coalesce(t.dashboard_browsers,0) as dashboard_browsers,
  coalesce(t.link_copiers,0) as link_copiers,
  coalesce(t.successful_shares,0) as successful_shares,
  coalesce((select jsonb_object_agg(s.source,jsonb_strip_nulls(to_jsonb(s)-'day'-'source'))
    from totals s where s.day=d.day and s.source <> 'all'), '{}'::jsonb) as sources,
  coalesce((select jsonb_object_agg(route, jsonb_build_array(browsers,events))
    from public.activity_daily where day=d.day and event='page' and source='all'
    and route <> 'all'), '{}'::jsonb) as routes_browsers_and_views
from dates d
left join totals t on t.day=d.day and t.source='all'
left join accounts a on a.day=d.day
left join confirmations c on c.day=d.day
order by d.day desc;

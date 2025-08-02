-- drop the conflicting single-parameter set_user_timezone function
-- keeping the original two-parameter version from 20250703000000_add_email_notification_system.sql

drop function if exists public.set_user_timezone(text);

-- verify the correct function still exists
comment on function public.set_user_timezone(uuid, text) is 'sets the timezone for a specific user with iana timezone validation';
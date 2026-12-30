-- Release only after clients use submit-feedback. Only the function may
-- create feedback. Recipients can mark it read and use the existing RPCs.
drop policy if exists "Anyone can insert feedback" on public.feedback;
revoke insert, update on public.feedback from public, anon, authenticated;
grant update (is_read) on public.feedback to authenticated;
grant insert on public.feedback to service_role;
alter policy "Users can read own feedback" on public.feedback
  using ((select auth.uid()) = user_id and deliver_at <= now());

-- Preference writes use the caller's existing row policies.
alter function public.set_user_timezone(uuid, text) security invoker;
revoke execute on function public.set_user_timezone(uuid, text) from anon, public;
grant execute on function public.set_user_timezone(uuid, text) to authenticated;

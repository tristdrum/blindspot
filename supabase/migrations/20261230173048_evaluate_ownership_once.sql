-- Let Postgres evaluate the signed-in ID once per statement.
alter policy "Users can update own feedback metadata" on public.feedback
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
alter policy "Users can read own notification logs" on public.email_notification_log
  using ((select auth.uid()) = user_id);
alter policy "Users can read own share history" on public.user_share_history
  using ((select auth.uid()) = user_id);
alter policy "Users can insert own share history" on public.user_share_history
  with check ((select auth.uid()) = user_id);
alter policy "Users can read own preferences" on public.user_preferences
  using ((select auth.uid()) = user_id);
alter policy "Users can insert own preferences" on public.user_preferences
  with check ((select auth.uid()) = user_id);
alter policy "Users can update own preferences" on public.user_preferences
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

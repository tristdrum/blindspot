-- Configure pg_cron job to trigger email digest function hourly
-- This migration sets up a cron job that runs every hour to check for users who need email notifications

-- Enable pg_cron and pg_net extensions if not already enabled
CREATE EXTENSION IF NOT EXISTS pg_cron;
CREATE EXTENSION IF NOT EXISTS pg_net;

-- Grant usage on cron schema to postgres role
GRANT USAGE ON SCHEMA cron TO postgres;
GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA cron TO postgres;

-- Create the cron job to run every hour
-- The job calls our Edge Function with the current hour as a parameter
SELECT cron.schedule(
  'send-feedback-email-digests', -- Job name
  '0 * * * *', -- Run at the start of every hour
  $$
  select
  net.http_post(
      url:='https://qhporcxkujdqindxevyn.supabase.co/functions/v1/send-feedback-digest',
      headers:=jsonb_build_object('Authorization', 'Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InFocG9yY3hrdWpkcWluZHhldnluIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc1MDk0MTg0MCwiZXhwIjoyMDY2NTE3ODQwfQ.8s6vGwfK_-Js4nb-QKUGZWEYxLgUOpH3oF9LO6zyLMU'), 
      timeout_milliseconds:=5000
  ) as request_id;
  $$
);

-- Create a function to manually trigger email digest for testing
CREATE OR REPLACE FUNCTION trigger_email_digest_manually(p_hour integer DEFAULT NULL)
RETURNS bigint
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_request_id bigint;
  v_hour integer;
BEGIN
  -- Use provided hour or current hour
  v_hour := COALESCE(p_hour, EXTRACT(hour FROM NOW() AT TIME ZONE 'UTC'));
  
  -- Make the HTTP request
  SELECT net.http_post(
    url := current_setting('app.settings.supabase_url') || '/functions/v1/send-feedback-digest',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'Authorization', 'Bearer ' || current_setting('app.settings.supabase_service_role_key')
    ),
    body := jsonb_build_object('hour', v_hour)
  ) INTO v_request_id;
  
  RETURN v_request_id;
END;
$$;

-- Add comment to explain the function
COMMENT ON FUNCTION trigger_email_digest_manually IS 'Manually trigger the email digest function for testing. Optionally specify an hour (0-23).';

-- Create a view to monitor cron job status
CREATE OR REPLACE VIEW email_digest_cron_status AS
SELECT 
  jobname,
  schedule,
  active,
  jobid,
  database,
  username,
  command
FROM cron.job
WHERE jobname = 'send-feedback-email-digests';

-- Create a view to see recent cron job runs
CREATE OR REPLACE VIEW email_digest_cron_history AS
SELECT 
  j.jobname,
  d.jobid,
  d.database,
  d.username,
  d.command,
  d.status,
  d.return_message,
  d.start_time,
  d.end_time,
  d.end_time - d.start_time as duration
FROM cron.job_run_details d
JOIN cron.job j ON j.jobid = d.jobid
WHERE j.jobname = 'send-feedback-email-digests'
ORDER BY d.start_time DESC
LIMIT 100;
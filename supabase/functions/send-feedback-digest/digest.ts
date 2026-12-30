import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "../../../src/types/database.ts";
import { renderFeedbackDigestEmail } from "../_shared/email-templates.ts";
import type { SendEmail } from "../_shared/resend-client.ts";
import type { DigestPreferences } from "../_shared/types.ts";

type Client = SupabaseClient<Database>;

// Mirrors get_users_for_email_digest for accounts predating the preferences trigger.
const defaultPreferences: DigestPreferences = {
  timezone: "UTC",
  notification_time: "07:00:00",
  email_notifications_enabled: true,
};

export function isDigestDue(
  preferences: DigestPreferences | null,
  now: Date,
): boolean {
  const { timezone, notification_time, email_notifications_enabled } =
    preferences ?? defaultPreferences;
  if (!email_notifications_enabled) return false;

  // Hourly cron runs on the UTC hour. Use the first tick at or after the local
  // notification time, including zones with half-hour and quarter-hour offsets.
  const localTime = new Intl.DateTimeFormat("en-GB", {
    timeZone: timezone,
    hourCycle: "h23",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  }).format(now);
  const seconds = (time: string) => {
    const [hours, minutes, seconds = 0] = time.split(":").map(Number);
    return (hours * 60 + minutes) * 60 + seconds;
  };
  const elapsed = seconds(localTime) - seconds(notification_time);
  return (elapsed + 86_400) % 86_400 < 3_600;
}

function pendingFeedback<Columns extends string>(
  db: Client,
  columns: Columns,
  cutoff: string,
) {
  return db.from("feedback").select(columns)
    .eq("email_sent", "pending")
    .eq("is_read", false)
    .is("deleted_at", null)
    .is("archived_at", null)
    .lte("deliver_at", cutoff);
}

async function processRecipient(
  db: Client,
  send: SendEmail,
  userId: string,
  now: Date,
) {
  const { data: preferences, error } = await db.from("user_preferences")
    .select("email_notifications_enabled,timezone,notification_time")
    .eq("user_id", userId)
    .maybeSingle();
  if (error) throw error;
  if (!isDigestDue(preferences, now)) return;

  const { data: { user }, error: authError } = await db.auth.admin.getUserById(
    userId,
  );
  if (authError) throw authError;
  if (!user?.email || !user.email_confirmed_at) return;

  // Recheck eligibility before rendering. Notification email only needs IDs.
  const { data: feedbacks, error: readError } = await pendingFeedback(
    db,
    "id",
    now.toISOString(),
  )
    .eq("user_id", userId)
    .order("deliver_at")
    .order("id");
  if (readError) throw readError;
  if (feedbacks.length === 0) return;

  const nickname = user.user_metadata?.nickname;
  const feedbackIds = feedbacks.map(({ id }) => id);
  const sent = await send({
    to: user.email,
    subject: feedbacks.length === 1
      ? "You have new feedback to reflect on"
      : `You have ${feedbacks.length} new feedback to reflect on`,
    html: renderFeedbackDigestEmail({
      nickname: typeof nickname === "string" ? nickname : undefined,
      feedbackCount: feedbacks.length,
    }),
    feedbackIds,
  });

  const { error: markError } = await db.rpc("mark_feedback_emails_sent", {
    p_user_id: userId,
    p_feedback_ids: feedbackIds,
    p_status: sent ? "sent" : "failed",
  });
  if (markError) throw markError;

  const { error: logError } = await db.from("email_notification_log").insert({
    user_id: userId,
    feedback_ids: feedbackIds,
    status: sent ? "success" : "failed",
  });
  if (logError) throw logError;
  return sent ? "success" : "failures";
}

export async function processDigests(db: Client, send: SendEmail, now: Date) {
  const results = { success: 0, failures: 0 };
  const pageSize = 100;
  let cursor: string | undefined;
  while (true) {
    // Seek by user rather than offset, as successfully processed rows disappear.
    let query = pendingFeedback(db, "user_id", now.toISOString()).order(
      "user_id",
    ).limit(pageSize);
    if (cursor) query = query.gt("user_id", cursor);
    const { data, error } = await query;
    if (error) throw error;

    for (const userId of new Set(data.map((row) => row.user_id))) {
      try {
        const status = await processRecipient(db, send, userId, now);
        if (status) results[status]++;
      } catch {
        results.failures++;
      }
    }
    if (data.length < pageSize) break;
    cursor = data[data.length - 1].user_id;
  }
  return results;
}

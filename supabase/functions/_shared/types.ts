import type { Database } from "../../../src/types/database.ts";

type Tables = Database["public"]["Tables"];

export type DigestPreferences = Pick<
  Tables["user_preferences"]["Row"],
  "timezone" | "email_notifications_enabled" | "notification_time"
>;

export type DigestFeedback = Pick<Tables["feedback"]["Row"], "id" | "content">;

export type DigestEmail = {
  nickname?: string;
  feedbacks: DigestFeedback[];
};

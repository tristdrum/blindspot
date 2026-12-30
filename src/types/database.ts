// Public schema from supabase/migrations. The required insert columns have no default.
type Table<Row, RequiredColumns extends keyof Row> = {
  Row: Row
  Insert: Pick<Row, RequiredColumns> & Partial<Omit<Row, RequiredColumns>>
  Update: Partial<Row>
  Relationships: []
}

type EmailStatus = 'pending' | 'sent' | 'failed'

type FeedbackAction = {
  Args: { feedback_id: string }
  Returns: undefined
}

type Timezone = {
  name: string
  abbrev: string
  utc_offset: string
  is_dst: boolean
}

export type Database = {
  public: {
    Tables: {
      feedback: Table<{
        id: string
        user_id: string
        content: string
        is_ai_rewritten: boolean | null
        deliver_at: string
        is_read: boolean | null
        deleted_at: string | null
        archived_at: string | null
        is_favorite: boolean | null
        email_sent: EmailStatus
      }, 'user_id' | 'content'>
      user_share_history: Table<{
        id: string
        user_id: string
        platform: string
        shared_at: string
        created_at: string
      }, 'user_id' | 'platform'>
      user_preferences: Table<{
        user_id: string
        timezone: string
        email_notifications_enabled: boolean
        notification_time: string
        created_at: string
        updated_at: string
      }, 'user_id'>
      email_notification_log: Table<{
        id: string
        user_id: string
        feedback_ids: string[]
        sent_at: string
        status: 'success' | 'failed'
        error_message: string | null
        created_at: string
      }, 'user_id' | 'feedback_ids' | 'status'>
    }
    Views: {
      email_digest_cron_status: {
        Row: {
          jobname: string | null
          schedule: string | null
          active: boolean | null
          jobid: number | null
          database: string | null
          username: string | null
          command: string | null
        }
        Relationships: []
      }
      email_digest_cron_history: {
        Row: {
          jobname: string | null
          jobid: number | null
          database: string | null
          username: string | null
          command: string | null
          status: string | null
          return_message: string | null
          start_time: string | null
          end_time: string | null
          duration: string | null
        }
        Relationships: []
      }
    }
    Functions: {
      archive_feedback: FeedbackAction
      unarchive_feedback: FeedbackAction
      soft_delete_feedback: FeedbackAction
      toggle_favorite: FeedbackAction
      get_user_nickname: {
        Args: { user_id: string }
        Returns: string | null
      }
      check_email_exists: {
        Args: { user_email: string }
        Returns: boolean
      }
      check_user_exists: {
        Args: { user_id: string }
        Returns: boolean
      }
      delete_user: {
        Args: never
        Returns: { success: true; message: string } | { error: string }
      }
      get_latest_share_timestamps: {
        Args: { p_user_id: string }
        Returns: { platform: string; last_shared_at: string }[]
      }
      set_user_timezone: {
        Args: { p_user_id: string; p_timezone: string }
        Returns: boolean
      }
      get_available_timezones: {
        Args: never
        Returns: Timezone[]
      }
      search_timezones: {
        Args: { search_term: string }
        Returns: Timezone[]
      }
      is_valid_timezone: {
        Args: { timezone_name: string }
        Returns: boolean
      }
      get_user_current_time: {
        Args: { p_user_id: string }
        Returns: string
      }
      get_users_for_email_digest: {
        Args: { p_hour: number }
        Returns: { user_id: string; email: string | null; timezone: string; feedback_count: number }[]
      }
      mark_feedback_emails_sent: {
        Args: { p_user_id: string; p_feedback_ids: string[]; p_status: EmailStatus }
        Returns: undefined
      }
      trigger_email_digest_manually: {
        Args: { p_hour?: number | null }
        Returns: number
      }
    }
    Enums: {
      email_status: EmailStatus
    }
    CompositeTypes: { [_ in never]: never }
  }
}

export type Feedback = Database['public']['Tables']['feedback']['Row']

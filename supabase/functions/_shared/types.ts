export interface Feedback {
  id: string
  user_id: string
  content: string
  is_ai_rewritten: boolean
  deliver_at: string
  is_read: boolean
  deleted_at: string | null
  archived_at: string | null
  is_favorite: boolean
  email_sent: 'pending' | 'sent' | 'failed'
}

export interface UserWithFeedback {
  user_id: string
  email: string
  timezone: string
  feedback_count: number
  nickname?: string
  feedbacks: Feedback[]
}

export interface EmailNotificationLog {
  user_id: string
  feedback_ids: string[]
  status: 'success' | 'failed'
  error_message?: string
}
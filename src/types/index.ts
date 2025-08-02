export interface User {
  id: string
  email: string
  created_at: string
}

export interface FeedbackForm {
  content: string
  useAI: boolean
  delay: 'immediate' | '1week' | '1month'
  isAiRewritten?: boolean
}

export interface FeedbackStats {
  total: number
  unread: number
  thisWeek: number
}
import { anonymousPost } from './anonymous'
import { supabase } from './supabase'
import type { FeedbackForm } from '../types'
import type { Feedback } from '../types/database'

export const submitFeedback = async (userId: string, feedback: FeedbackForm, approval: string) => {
  const { content, delay, isAiRewritten = false } = feedback
  const result = await anonymousPost<{ ok: boolean }>('functions/v1/submit-feedback', {
    userId, content, delay, isAiRewritten, approval,
  })
  if (!result.error && result.data?.ok !== true) throw new Error('Submission not confirmed')
  return result
}

export async function listFeedback(archived: boolean): Promise<Feedback[]> {
  // The SDK supplies the signed-in session. Only the function can return readable feedback.
  const { data, error } = await supabase.functions.invoke<{ feedback: Feedback[] }>('list-feedback', {
    body: { archived },
  })
  if (error || !Array.isArray(data?.feedback) || Object.keys(data).length !== 1 ||
    data.feedback.some(row => typeof row?.id !== 'string' || typeof row.content !== 'string' ||
      !Number.isFinite(Date.parse(row.deliver_at)) ||
      (row.archived_at != null && !Number.isFinite(Date.parse(row.archived_at))))) {
    throw new Error('Feedback unavailable')
  }
  return data.feedback
}

export const markAsRead = async (feedbackId: string) => {
  const { error } = await supabase
    .from('feedback')
    .update({ is_read: true })
    .eq('id', feedbackId)

  return { error }
}

export const archiveFeedback = async (feedbackId: string) => {
  const { error } = await supabase.rpc('archive_feedback', {
    feedback_id: feedbackId
  })

  return { error }
}

export const unarchiveFeedback = async (feedbackId: string) => {
  const { error } = await supabase.rpc('unarchive_feedback', {
    feedback_id: feedbackId
  })

  return { error }
}

export const softDeleteFeedback = async (feedbackId: string) => {
  const { error } = await supabase.rpc('soft_delete_feedback', {
    feedback_id: feedbackId
  })

  return { error }
}

export const toggleFavorite = async (feedbackId: string) => {
  const { error } = await supabase.rpc('toggle_favorite', {
    feedback_id: feedbackId
  })

  return { error }
}

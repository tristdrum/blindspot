import { supabase } from './supabase'
import type { FeedbackForm } from '../types'

export const submitFeedback = async (userId: string, feedback: FeedbackForm, approval: string) => {
  const { content, delay, isAiRewritten = false } = feedback
  return supabase.functions.invoke('submit-feedback', {
    body: { userId, content, delay, isAiRewritten, approval },
  })
}

export const getFeedback = async (userId: string) => {
  const { data, error } = await supabase
    .from('feedback')
    .select('*')
    .eq('user_id', userId)
    .is('deleted_at', null)
    .is('archived_at', null)
    .lte('deliver_at', new Date().toISOString())
    .order('deliver_at', { ascending: false })

  return { data, error }
}

export const markAsRead = async (feedbackId: string) => {
  const { error } = await supabase
    .from('feedback')
    .update({ is_read: true })
    .eq('id', feedbackId)

  return { error }
}

export const getFeedbackStats = async (userId: string) => {
  const oneWeekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString()
  
  const { data, error } = await supabase
    .from('feedback')
    .select('is_read, deliver_at')
    .eq('user_id', userId)
    .is('deleted_at', null)
    .is('archived_at', null)
    .lte('deliver_at', new Date().toISOString())

  if (error) return { stats: null, error }

  const stats = {
    total: data?.length || 0,
    unread: data?.filter(f => !f.is_read).length || 0,
    thisWeek: data?.filter(f => f.deliver_at >= oneWeekAgo).length || 0,
  }

  return { stats, error: null }
}

export const getArchivedFeedback = async (userId: string) => {
  const { data, error } = await supabase
    .from('feedback')
    .select('*')
    .eq('user_id', userId)
    .is('deleted_at', null)
    .not('archived_at', 'is', null)
    .lte('deliver_at', new Date().toISOString())
    .order('archived_at', { ascending: false })

  return { data, error }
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

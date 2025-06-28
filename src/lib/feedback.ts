import { supabase } from './supabase'
import { FeedbackForm } from '../types'

export const submitFeedback = async (userId: string, feedback: FeedbackForm) => {
  const randomHours = () => (Math.random() * 96 - 48) * 60 * 60 * 1000
  
  const delayMap = {
    immediate: null,
    '1week': new Date(Date.now() + 7 * 24 * 60 * 60 * 1000 + randomHours()).toISOString(),
    '1month': new Date(Date.now() + 30 * 24 * 60 * 60 * 1000 + randomHours()).toISOString(),
  }

  const { data, error } = await supabase
    .from('feedback')
    .insert({
      user_id: userId,
      content: feedback.content,
      original_content: null,
      is_ai_rewritten: false,
      delay_until: delayMap[feedback.delay],
    })

  return { data, error }
}

export const getFeedback = async (userId: string) => {
  const { data, error } = await supabase
    .from('feedback')
    .select('*')
    .eq('user_id', userId)
    .is('deleted_at', null)
    .or(`delay_until.is.null,delay_until.lt.${new Date().toISOString()}`)
    .order('created_at', { ascending: false })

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
    .select('id, is_read, created_at')
    .eq('user_id', userId)
    .is('deleted_at', null)
    .or(`delay_until.is.null,delay_until.lt.${new Date().toISOString()}`)

  if (error) return { stats: null, error }

  const stats = {
    total: data?.length || 0,
    unread: data?.filter(f => !f.is_read).length || 0,
    thisWeek: data?.filter(f => f.created_at >= oneWeekAgo).length || 0,
  }

  return { stats, error: null }
}

export const softDeleteFeedback = async (feedbackId: string) => {
  const { error } = await supabase.rpc('soft_delete_feedback', {
    feedback_id: feedbackId
  })

  return { error }
}
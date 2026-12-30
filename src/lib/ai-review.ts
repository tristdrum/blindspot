import { supabase } from './supabase'

export interface AIReviewResult {
  approved: boolean
  category: 'approve' | 'elaborate' | 'reject' | 'insult' | 'irrelevant'
  feedback: string
  suggestedContent?: string
  approval?: string
  rewriteApproval?: string
}

export async function getInstantReview(content: string, userId: string): Promise<AIReviewResult> {
  const { data, error } = await supabase.functions.invoke<AIReviewResult>('review-feedback', {
    body: { content, userId },
  })
  if (error || !data?.feedback || (data.approved && !data.approval) ||
      (data.suggestedContent && !data.rewriteApproval)) {
    throw new Error('Review unavailable')
  }
  return data
}

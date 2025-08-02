import { supabase } from './supabase'

export interface AIReviewResult {
  approved: boolean
  category: 'approve' | 'elaborate' | 'reject' | 'insult' | 'irrelevant'
  feedback: string
  suggestedContent?: string
}

export const getInstantReview = async (content: string): Promise<AIReviewResult> => {
  try {
    // Call the Supabase Edge Function for AI review
    const { data, error } = await supabase.functions.invoke('review-feedback', {
      body: { content }
    })

    if (error) {
      console.error('Edge function error:', error)
      throw error
    }

    if (!data) {
      throw new Error('No response from AI review service')
    }

    // The edge function returns the AIReviewResult directly
    return data as AIReviewResult
  } catch (error) {
    console.error('AI review failed:', error)
    // Fallback: approve with generic message if AI fails
    return {
      approved: true,
      category: 'approve',
      feedback: "AI review unavailable. Please ensure your feedback is constructive and kind.",
      suggestedContent: undefined
    }
  }
}
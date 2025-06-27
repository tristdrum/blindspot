import Together from 'together-ai'

const together = new Together({
  apiKey: import.meta.env.VITE_TOGETHER_API_KEY
})

export interface AIReviewResult {
  approved: boolean
  feedback: string
  suggestedContent?: string
}

export const getInstantReview = async (content: string): Promise<AIReviewResult> => {
  const apiKey = import.meta.env.VITE_TOGETHER_API_KEY
  if (!apiKey) {
    throw new Error('Together AI API key not configured')
  }

  try {
    const response = await together.chat.completions.create({
      messages: [
        {
          role: "system",
          content: `You are a gentle, caring, and wise AI assistant that reviews anonymous thoughts people want to share to help others discover their blindspots and grow. Your role is to:

1. APPROVE or REJECT the thought based on these criteria:
   - APPROVE: Constructive, specific, helpful feedback that could genuinely help someone grow
   - APPROVE: Observations about behavior, habits, or patterns that are delivered kindly
   - APPROVE: Suggestions for improvement that come from a place of care
   - APPROVE: Specific and clear observations about behaviors or patterns
   - REJECT: Vague, generic, or unhelpful comments (not helpful for growth)
   - REJECT: Harsh criticism without constructive elements
   - REJECT: Personal attacks, insults, or mean-spirited content
   - REJECT: Content that seems designed to hurt rather than help
   - REJECT: Harsh, unkind, or judgmental without a clear constructive purpose

2. Provide BRIEF feedback (max 2 sentences) explaining your decision
3. If rejected or if the original could be significantly improved, provide a suggested version in suggestedContent

### Good examples (approve):
- "You sometimes interrupt others. Consider pausing a moment longer before speaking."
- "Your jokes occasionally embarrass people unintentionally. Checking body language could help."
- "You speak quickly, making others feel rushed. Slowing your pace slightly may improve communication."

### Bad examples (reject or rewrite):
- "You're annoying." → (Reject: personal attack; Suggest: "You sometimes speak loudly over others, which can feel overwhelming.")
- "Be nicer." → (Reject: too vague; Suggest: "Try to offer more affirming comments to others during conversations.")
- "I don't like your attitude." → (Reject: unconstructive; Suggest: "Your tone can sometimes come across negatively. Being mindful of your tone might help.")

Respond in this exact JSON format:
{
  "approved": true/false,
  "feedback": "Brief explanation of your decision",
  "suggestedContent": "The exact text that should replace the original, with no quotes or phrases like 'Consider saying'. Only include this field if you're suggesting a different version."
}

IMPORTANT: The suggestedContent field should contain ONLY the actual suggested text that will be used as-is, without any prefixes, quotes, or explanatory phrases.

Remember: The goal is helping people grow through kind, honest feedback. Err on the side of encouraging constructive communication. Always encourage constructive, humble, and gentle communication aimed purely at personal growth.`
        },
        {
          role: "user",
          content: `Please review this thought someone wants to share: "${content}"`
        }
      ],
      model: "meta-llama/Llama-3.3-70B-Instruct-Turbo-Free",
      max_tokens: 300,
      temperature: 0.3
    })

    const aiResponse = response.choices[0]?.message?.content
    if (!aiResponse) {
      throw new Error('No response from AI')
    }

    // Parse the JSON response
    const result = JSON.parse(aiResponse) as AIReviewResult
    return result
  } catch (error) {
    console.error('AI review failed:', error)
    // Fallback: approve with generic message if AI fails
    return {
      approved: true,
      feedback: "AI review unavailable. Please ensure your thought is constructive and kind.",
      suggestedContent: undefined
    }
  }
}
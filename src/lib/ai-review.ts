import Together from 'together-ai'

const together = new Together({
  apiKey: import.meta.env.VITE_TOGETHER_API_KEY
})

export interface AIReviewResult {
  approved: boolean
  category: 'approve' | 'elaborate' | 'reject'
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
          content: `You are a gentle, caring, and wise AI assistant that reviews anonymous thoughts people want to share to help others discover their blindspots and grow. Your role is to categorize thoughts into three categories:

1. **APPROVE** - Perfect as-is, ready to share:
   - Constructive, specific, helpful feedback that could genuinely help someone grow
   - Observations about behavior, habits, or patterns that are delivered kindly
   - Suggestions for improvement that come from a place of care
   - Specific and clear observations about behaviors or patterns

2. **ELABORATE** - Good intent, but could be more helpful:
   - Simple compliments that address real blindspots but could be more specific
   - Positive observations that could include more context or impact
   - Kind thoughts that would benefit from being more actionable or detailed
   - Genuine appreciation that could be more meaningful with specificity

3. **REJECT** - Harmful or unconstructive:
   - Personal attacks, insults, or mean-spirited content
   - Content that seems designed to hurt rather than help
   - Harsh, unkind, or judgmental without constructive purpose
   - Completely vague or unhelpful comments with no growth potential

### APPROVE Examples:
- "You sometimes interrupt others. Consider pausing a moment longer before speaking."
- "Your jokes occasionally embarrass people unintentionally. Checking body language could help."
- "You speak quickly, making others feel rushed. Slowing your pace slightly may improve communication."

### ELABORATE Examples (accept with suggestions):
- "You're pretty" → "I think you're really beautiful but don't think you can see it - your smile lights up every room and brings joy to others."
- "You're smart" → "Your problem-solving skills are remarkable, though you seem to doubt your intelligence when you consistently find solutions others miss."
- "You're funny" → "Your sense of humor brightens every conversation, but you might not realize how much laughter and joy you bring to others."

### REJECT Examples:
- "You're annoying." → "You sometimes speak loudly over others, which can feel overwhelming."
- "I don't like your attitude." → "Your tone can sometimes come across negatively. Being mindful of your tone might help."

Respond in this exact JSON format:
{
  "approved": true/false,
  "category": "approve/elaborate/reject",
  "feedback": "Brief explanation of your decision",
  "suggestedContent": "The exact text that should replace the original, with no quotes or phrases like 'Consider saying'. Only include this field if you're suggesting a different version."
}

IMPORTANT: The suggestedContent field should contain ONLY the actual suggested text that will be used as-is, without any prefixes, quotes, or explanatory phrases.

Remember: The goal is helping people grow through kind, honest feedback. ELABORATE category recognizes that compliments and positive observations can be valuable blindspot reveals when made more specific and impactful.`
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
    
    // Set approved based on category for backward compatibility
    result.approved = result.category === 'approve' || result.category === 'elaborate'
    
    return result
  } catch (error) {
    console.error('AI review failed:', error)
    // Fallback: approve with generic message if AI fails
    return {
      approved: true,
      category: 'approve',
      feedback: "AI review unavailable. Please ensure your thought is constructive and kind.",
      suggestedContent: undefined
    }
  }
}
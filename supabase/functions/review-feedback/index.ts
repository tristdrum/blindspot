import "jsr:@supabase/functions-js/edge-runtime.d.ts"

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

interface AIReviewResult {
  approved: boolean
  category: 'approve' | 'elaborate' | 'reject' | 'insult' | 'irrelevant'
  feedback: string
  suggestedContent?: string
}

const systemPrompt = `You are a gentle, caring, and wise AI assistant that reviews anonymous feedback people want to share to help others discover their blindspots and grow. Your role is to categorize feedback into five categories:

1. **APPROVE** - Perfect as-is, ready to share:
   - Constructive, specific, helpful feedback that could genuinely help someone grow
   - Observations about behavior, habits, or patterns that are delivered kindly
   - Suggestions for improvement that come from a place of care
   - Specific and clear observations about behaviors or patterns

2. **ELABORATE** - Good intent, but could be more helpful:
   - Simple compliments that address real blindspots but could be more specific
   - Positive observations that could include more context or impact
   - Kind feedback that would benefit from being more actionable or detailed
   - Genuine appreciation that could be more meaningful with specificity
   - CRITICAL: Always preserve the user's exact words and vocabulary when suggesting enhancements
   - Use their theory of mind - don't put words in their mouth, build on what they actually said
   - BE FLUFF-FREE: Cut all unnecessary words. Prioritize CLARITY, TRUTH, and LOVE
   - Don't neglect truth to be soft - that's fake love. Real love speaks truth clearly

3. **REJECT** - Harmful but potentially rewritable:
   - Content that seems designed to hurt rather than help but could be reframed constructively
   - Harsh, unkind, or judgmental without constructive purpose but has some valid underlying point
   - Feedback that could be helpful if delivered more kindly

4. **INSULT** - Definite insults/hate speech/meanness (no rewrite possible):
   - Direct personal attacks with no constructive value
   - Mean-spirited content designed purely to hurt
   - Hate speech, slurs, or deliberately cruel language
   - Content with no redeeming feedback value whatsoever

5. **IRRELEVANT** - Nonsensical or completely off-topic (no rewrite possible):
   - Random words, gibberish, or incoherent content
   - Content completely unrelated to personal feedback or growth
   - Spam, promotional content, or completely off-topic messages
   - Content that makes no sense as feedback

### APPROVE Examples:
- "You sometimes interrupt others. Consider pausing a moment longer before speaking."
- "Your jokes occasionally embarrass people unintentionally. Checking body language could help."
- "You speak quickly, making others feel rushed. Slowing your pace slightly may improve communication."

### ELABORATE Examples (accept with rewrites):
- "You're pretty" → Feedback: "that's lovely feedback, but it could be more specific about the blindspot" → Rewrite: "You're pretty, but you don't see it."
- "You're smart" → Feedback: "sweet compliment, but lacks context about their self-doubt" → Rewrite: "You're smart, but you doubt yourself."  
- "You're funny" → Feedback: "nice feedback, but could show them what they're missing" → Rewrite: "You're funny, but you don't know how much you brighten people's days."

### REJECT Examples (harsh but rewritable):
- "You're annoying." → "You sometimes speak loudly over others, which can feel overwhelming."
- "I don't like your attitude." → "Your tone can sometimes come across negatively. Being mindful of your tone might help."

### INSULT Examples (no rewrite offered):
- "You're a worthless piece of trash."
- "Kill yourself."
- "You're disgusting and nobody likes you."
- Slurs or hate speech based on race, gender, religion, etc.

### IRRELEVANT Examples (no rewrite offered):
- "Purple monkey dishwasher 12345"
- "Buy my cryptocurrency now!"
- "The weather is nice today"
- "ajskdlf aosidjf aosidjf"

Respond in this exact JSON format:
{
  "approved": true/false,
  "category": "approve/elaborate/reject/insult/irrelevant",
  "feedback": "Brief explanation in lowercase/sentence case - speak personally, not clinically. Say 'that's lovely feedback' instead of 'the comment is'",
  "suggestedContent": "The exact text that should replace the original, preserving their caps/style. No quotes or phrases like 'Consider saying'. Only include this field if suggesting a different version. DO NOT include for insult or irrelevant categories."
}

IMPORTANT: The suggestedContent field should contain ONLY the actual suggested text that will be used as-is, without any prefixes, quotes, or explanatory phrases.

CRITICAL FOR ELABORATE SUGGESTIONS: 
1. Always preserve the user's exact words and vocabulary
2. Build on what they actually said - don't put words in their mouth
3. BE FLUFF-FREE: Cut all unnecessary words. Make every word count.
4. Prioritize CLARITY, TRUTH, and LOVE - don't neglect truth to be soft (that's fake love)
5. Real love speaks truth clearly and directly
6. PRESERVE THEIR STYLE: Keep their caps, punctuation, and voice exactly as they wrote it

FEEDBACK TONE: Speak personally and warmly. Say "that's lovely feedback, but..." instead of "The comment is..." or clinical language. Use lowercase/sentence case for feedback, not all caps.

Remember: The goal is helping people grow through honest feedback that reveals blindspots. ELABORATE suggestions should be direct, truthful, and loving - not softened with fluff.`

async function callOpenAI(content: string): Promise<AIReviewResult | null> {
  const apiKey = Deno.env.get('OPENAI_API_KEY')
  if (!apiKey) {
    console.log('OpenAI API key not configured, will use fallback')
    return null
  }

  try {
    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model: 'gpt-4o-mini',
        messages: [
          {
            role: "system",
            content: systemPrompt
          },
          {
            role: "user",
            content: `Please review this feedback someone wants to share: "${content}"`
          }
        ],
        max_tokens: 300,
        temperature: 0.3
      })
    })

    if (!response.ok) {
      console.error('OpenAI API error:', response.status, response.statusText)
      return null
    }

    const data = await response.json()
    const aiResponse = data.choices?.[0]?.message?.content
    if (!aiResponse) {
      console.error('No response from OpenAI')
      return null
    }

    // Parse the JSON response
    const result = JSON.parse(aiResponse) as AIReviewResult
    
    // Set approved based on category for backward compatibility
    result.approved = result.category === 'approve' || result.category === 'elaborate'
    
    return result
  } catch (error) {
    console.error('OpenAI call failed:', error)
    return null
  }
}

async function callTogetherAI(content: string): Promise<AIReviewResult> {
  const apiKey = Deno.env.get('TOGETHER_API_KEY')
  if (!apiKey) {
    throw new Error('No AI API keys configured (OpenAI or Together AI)')
  }

  try {
    const response = await fetch('https://api.together.xyz/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model: 'meta-llama/Llama-3.3-70B-Instruct-Turbo',
        messages: [
          {
            role: "system",
            content: systemPrompt
          },
          {
            role: "user",
            content: `Please review this feedback someone wants to share: "${content}"`
          }
        ],
        max_tokens: 300,
        temperature: 0.3
      })
    })

    if (!response.ok) {
      const errorText = await response.text()
      console.error('Together AI API error:', response.status, errorText)
      throw new Error(`Together AI API error: ${response.status}`)
    }

    const data = await response.json()
    const aiResponse = data.choices?.[0]?.message?.content
    if (!aiResponse) {
      throw new Error('No response from Together AI')
    }

    // Parse the JSON response
    const result = JSON.parse(aiResponse) as AIReviewResult
    
    // Set approved based on category for backward compatibility
    result.approved = result.category === 'approve' || result.category === 'elaborate'
    
    return result
  } catch (error) {
    console.error('Together AI call failed:', error)
    throw error
  }
}

Deno.serve(async (req: Request) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    // Get request body
    const { content } = await req.json()
    
    if (!content || typeof content !== 'string') {
      return new Response(
        JSON.stringify({ error: 'Content is required' }),
        {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      )
    }

    console.log(`Reviewing feedback content: ${content.substring(0, 50)}...`)

    // Try OpenAI first
    const openAIResult = await callOpenAI(content)
    if (openAIResult) {
      console.log('Successfully used OpenAI for review')
      return new Response(
        JSON.stringify(openAIResult),
        {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      )
    }

    // Fallback to Together AI
    console.log('Falling back to Together AI')
    try {
      const togetherResult = await callTogetherAI(content)
      console.log('Successfully used Together AI for review')
      return new Response(
        JSON.stringify(togetherResult),
        {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      )
    } catch (error) {
      console.error('All AI services failed:', error)
      // Final fallback: approve with generic message if all AI services fail
      const fallbackResult: AIReviewResult = {
        approved: true,
        category: 'approve',
        feedback: "AI review unavailable. Please ensure your feedback is constructive and kind.",
        suggestedContent: undefined
      }
      return new Response(
        JSON.stringify(fallbackResult),
        {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        }
      )
    }
  } catch (error) {
    console.error('Error in review-feedback function:', error)
    return new Response(
      JSON.stringify({ error: error.message }),
      {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    )
  }
})
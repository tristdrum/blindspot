import "jsr:@supabase/functions-js/edge-runtime.d.ts"
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.39.7'
import { createResendClient, sendEmail } from '../_shared/resend-client.ts'
import { renderFeedbackDigestEmail } from '../_shared/email-templates.ts'
import { UserWithFeedback, Feedback, EmailNotificationLog } from '../_shared/types.ts'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

Deno.serve(async (req: Request) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    // Initialize Supabase client
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    const supabase = createClient(supabaseUrl, supabaseServiceKey)
    
    // Initialize Resend client
    const resend = createResendClient()
    
    // Attempt to read optional JSON payload (hour only used for logging now)
    let requestedHour: number | undefined
    try {
      const body = await req.json()
      requestedHour = body?.hour
    } catch (parseError) {
      console.log('No JSON payload detected; continuing without hour filter')
    }
    
    console.log(`Processing email digests (requested hour: ${requestedHour ?? 'none'})`)
    
    // Gather all pending feedback entries
    const { data: pendingFeedbacks, error: pendingFeedbackError } = await supabase
      .from('feedback')
      .select('*')
      .eq('email_sent', 'pending')
    
    if (pendingFeedbackError) {
      throw new Error(`Failed to fetch pending feedback: ${pendingFeedbackError.message}`)
    }
    
    if (!pendingFeedbacks || pendingFeedbacks.length === 0) {
      console.log('No pending feedback found; nothing to send')
      return new Response(JSON.stringify({ message: 'No notifications to send' }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }
    
    const feedbackByUser = new Map<string, Feedback[]>()
    for (const feedback of pendingFeedbacks as Feedback[]) {
      if (!feedback.user_id) continue
      const existing = feedbackByUser.get(feedback.user_id) ?? []
      existing.push(feedback)
      feedbackByUser.set(feedback.user_id, existing)
    }
    
    const userIds = Array.from(feedbackByUser.keys())
    console.log(`Found ${pendingFeedbacks.length} pending feedback items across ${userIds.length} users`)
    
    if (userIds.length === 0) {
      console.log('Pending feedback exists but no valid user IDs were found')
      return new Response(JSON.stringify({ message: 'No notifications to send' }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }
    
    const { data: preferencesData, error: preferencesError } = await supabase
      .from('user_preferences')
      .select('user_id, timezone')
      .in('user_id', userIds)
    
    if (preferencesError) {
      console.error('Failed to fetch user preferences; defaulting to UTC for missing users', preferencesError)
    }
    
    const timezoneByUser = new Map<string, string>()
    if (preferencesData) {
      for (const pref of preferencesData) {
        if (pref?.user_id) {
          timezoneByUser.set(pref.user_id, pref.timezone ?? 'UTC')
        }
      }
    }
    
    // Process each user
    const results = await Promise.all(
      userIds.map(async (userId: string) => {
        try {
          const userFeedbacks = feedbackByUser.get(userId) ?? []
          
          if (!userFeedbacks.length) {
            console.log(`No pending feedback entries found when processing user ${userId}`)
            return { user_id: userId, status: 'skipped', reason: 'No pending feedback' }
          }
          
          const sortedFeedbacks = [...userFeedbacks].sort((a, b) => {
            const aTime = a.deliver_at ? new Date(a.deliver_at).getTime() : 0
            const bTime = b.deliver_at ? new Date(b.deliver_at).getTime() : 0
            return aTime - bTime
          })
          
          // Get user nickname and email from auth metadata
          const { data: authUser, error: authError } = await supabase.auth.admin.getUserById(userId)
          
          if (authError || !authUser?.user) {
            const message = authError?.message || 'Unknown auth error'
            console.error(`Failed to get user metadata for ${userId}: ${message}`)
            return { user_id: userId, status: 'error', error: `Auth lookup failed: ${message}` }
          }
          
          const authUserRecord = authUser.user
          const nickname = authUserRecord?.user_metadata?.nickname || 
                          authUserRecord?.raw_user_meta_data?.nickname
          const userEmail = authUserRecord?.email
          
          if (!userEmail) {
            console.error(`User ${userId} is missing an email address; skipping`)
            return { user_id: userId, status: 'error', error: 'Missing user email' }
          }
          
          const timezone = timezoneByUser.get(userId) || 
                          authUserRecord?.user_metadata?.timezone || 
                          authUserRecord?.raw_user_meta_data?.timezone || 
                          'UTC'
          
          // Prepare user data for email
          const userWithFeedback: UserWithFeedback = {
            user_id: userId,
            email: userEmail,
            timezone,
            feedback_count: sortedFeedbacks.length,
            nickname,
            feedbacks: sortedFeedbacks as Feedback[],
          }
          
          // Render email
          const emailHtml = renderFeedbackDigestEmail(userWithFeedback)
          
          // Send email
          const subject = sortedFeedbacks.length === 1 
            ? 'You have new feedback to reflect on'
            : `You have ${sortedFeedbacks.length} new feedback to reflect on`
            
          console.log(`Sending digest to ${userEmail} for ${sortedFeedbacks.length} feedback item(s)`)
          const emailResult = await sendEmail(resend, userEmail, subject, emailHtml)
          
          if (emailResult.success) {
            // Mark feedback as sent
            const feedbackIds = sortedFeedbacks.map(f => f.id)
            
            try {
              const { error: updateError } = await supabase.rpc('mark_feedback_emails_sent', {
                p_user_id: userId,
                p_feedback_ids: feedbackIds,
                p_status: 'sent'
              })
              
              if (updateError) {
                console.error(`Failed to update feedback status to sent:`, updateError)
                throw new Error(`Status update failed: ${updateError.message}`)
              } else {
                console.log(`Successfully marked ${feedbackIds.length} feedback items as sent`)
              }
            } catch (statusError) {
              console.error(`Error in status update:`, statusError)
              // Don't fail the whole operation, but log the issue
            }
            
            // Log success
            const log: EmailNotificationLog = {
              user_id: userId,
              feedback_ids: feedbackIds,
              status: 'success',
            }
            
            await supabase.from('email_notification_log').insert(log)
            
            return { user_id: userId, status: 'success', feedbackCount: sortedFeedbacks.length }
          } else {
            // Mark feedback as failed
            const feedbackIds = sortedFeedbacks.map(f => f.id)
            
            try {
              const { error: updateError } = await supabase.rpc('mark_feedback_emails_sent', {
                p_user_id: userId,
                p_feedback_ids: feedbackIds,
                p_status: 'failed'
              })
              
              if (updateError) {
                console.error(`Failed to update feedback status to failed:`, updateError)
              } else {
                console.log(`Successfully marked ${feedbackIds.length} feedback items as failed`)
              }
            } catch (statusError) {
              console.error(`Error in failed status update:`, statusError)
            }
            
            // Log failure
            const log: EmailNotificationLog = {
              user_id: userId,
              feedback_ids: feedbackIds,
              status: 'failed',
              error_message: emailResult.error,
            }
            
            await supabase.from('email_notification_log').insert(log)
            
            return { user_id: userId, status: 'failed', error: emailResult.error }
          }
        } catch (error) {
          console.error(`Error processing user ${userId}:`, error)
          return { user_id: userId, status: 'error', error: error.message }
        }
      })
    )
    
    // Count successes and failures
    const successCount = results.filter(r => r.status === 'success').length
    const failureCount = results.filter(r => r.status === 'failed' || r.status === 'error').length
    
    console.log(`Email digest processing complete: ${successCount} success, ${failureCount} failures`)
    
    return new Response(
      JSON.stringify({
        message: 'Email digest processing complete',
        results: {
          total: results.length,
          success: successCount,
          failures: failureCount,
          details: results,
        }
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    )
  } catch (error) {
    console.error('Error in send-feedback-digest function:', error)
    return new Response(
      JSON.stringify({ error: error.message }),
      {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    )
  }
})

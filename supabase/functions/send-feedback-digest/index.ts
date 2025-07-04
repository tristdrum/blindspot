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
    
    // Get request body
    const { hour } = await req.json()
    const currentHour = hour ?? new Date().getHours()
    
    console.log(`Processing email digests for hour: ${currentHour}`)
    
    // Get users who need email notifications
    const { data: usersToNotify, error: usersError } = await supabase
      .rpc('get_users_for_email_digest', { p_hour: currentHour })
    
    if (usersError) {
      throw new Error(`Failed to get users for notifications: ${usersError.message}`)
    }
    
    if (!usersToNotify || usersToNotify.length === 0) {
      console.log('No users need notifications at this hour')
      return new Response(JSON.stringify({ message: 'No notifications to send' }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }
    
    console.log(`Found ${usersToNotify.length} users to notify`)
    
    // Process each user
    const results = await Promise.all(
      usersToNotify.map(async (user: { user_id: string; email: string; timezone: string; feedback_count: number }) => {
        try {
          // Get user's feedback
          const { data: feedbacks, error: feedbackError } = await supabase
            .from('feedback')
            .select('*')
            .eq('user_id', user.user_id)
            .eq('email_sent', 'pending')
            .is('deleted_at', null)
            .is('archived_at', null)
            .eq('is_read', false)
            .lte('deliver_at', new Date().toISOString())
            .order('deliver_at', { ascending: true })
          
          if (feedbackError) {
            throw new Error(`Failed to get feedback: ${feedbackError.message}`)
          }
          
          if (!feedbacks || feedbacks.length === 0) {
            return { user_id: user.user_id, status: 'skipped', reason: 'No pending feedback' }
          }
          
          // Get user nickname from auth metadata
          const { data: authUser, error: authError } = await supabase.auth.admin.getUserById(user.user_id)
          
          if (authError) {
            console.error(`Failed to get user metadata: ${authError.message}`)
          }
          
          // Get nickname from user metadata
          const user_obj = authUser?.user || authUser
          const nickname = user_obj?.user_metadata?.nickname || 
                          user_obj?.raw_user_meta_data?.nickname ||
                          authUser?.user_metadata?.nickname || 
                          authUser?.raw_user_meta_data?.nickname
          
          // Prepare user data for email
          const userWithFeedback: UserWithFeedback = {
            user_id: user.user_id,
            email: user.email,
            timezone: user.timezone,
            feedback_count: feedbacks.length,
            nickname,
            feedbacks: feedbacks as Feedback[],
          }
          
          // Render email
          const emailHtml = renderFeedbackDigestEmail(userWithFeedback)
          
          // Send email
          const subject = feedbacks.length === 1 
            ? 'You have a new thought to reflect on'
            : `You have ${feedbacks.length} new thoughts to reflect on`
            
          const emailResult = await sendEmail(resend, user.email, subject, emailHtml)
          
          if (emailResult.success) {
            // Mark feedback as sent
            const feedbackIds = feedbacks.map(f => f.id)
            
            try {
              const { error: updateError } = await supabase.rpc('mark_feedback_emails_sent', {
                p_user_id: user.user_id,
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
              user_id: user.user_id,
              feedback_ids: feedbackIds,
              status: 'success',
            }
            
            await supabase.from('email_notification_log').insert(log)
            
            return { user_id: user.user_id, status: 'success', feedbackCount: feedbacks.length }
          } else {
            // Mark feedback as failed
            const feedbackIds = feedbacks.map(f => f.id)
            
            try {
              const { error: updateError } = await supabase.rpc('mark_feedback_emails_sent', {
                p_user_id: user.user_id,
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
              user_id: user.user_id,
              feedback_ids: feedbackIds,
              status: 'failed',
              error_message: emailResult.error,
            }
            
            await supabase.from('email_notification_log').insert(log)
            
            return { user_id: user.user_id, status: 'failed', error: emailResult.error }
          }
        } catch (error) {
          console.error(`Error processing user ${user.user_id}:`, error)
          return { user_id: user.user_id, status: 'error', error: error.message }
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
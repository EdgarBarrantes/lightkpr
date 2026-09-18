// Send Email Edge Function
// Processes notifications from the queue and sends emails via Resend

import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    // Only the notification processor (which authenticates with the service role key) may
    // trigger delivery; the anon key must not be able to force emails out of the queue.
    const authHeader = req.headers.get('Authorization') ?? ''
    const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    if (!serviceKey || authHeader !== `Bearer ${serviceKey}`) {
      return new Response(JSON.stringify({ success: false, error: 'Unauthorized' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      })
    }

    const { notificationId } = await req.json()

    if (!notificationId) {
      throw new Error('notificationId is required')
    }

    // Initialize Supabase client with service role key
    const supabaseAdmin = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '',
      {
        auth: {
          autoRefreshToken: false,
          persistSession: false
        }
      }
    )

    // Get notification details
    const { data: notification, error: fetchError } = await supabaseAdmin
      .from('notifications')
      .select('*')
      .eq('id', notificationId)
      .single()

    if (fetchError) {
      throw new Error(`Failed to fetch notification: ${fetchError.message}`)
    }

    if (!notification) {
      throw new Error('Notification not found')
    }

    // Check if already sent
    if (notification.status !== 'pending') {
      return new Response(
        JSON.stringify({
          success: false,
          message: `Notification already processed with status: ${notification.status}`
        }),
        {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          status: 400
        }
      )
    }

    // Get Resend API key
    const resendApiKey = Deno.env.get('RESEND_API_KEY')
    if (!resendApiKey) {
      throw new Error('RESEND_API_KEY environment variable is not set')
    }

    // Prepare email payload
    const emailPayload = {
      from: Deno.env.get('EMAIL_FROM') || 'LightKPR <noreply@lightkpr.com>',
      to: [notification.recipient_email],
      subject: notification.subject,
      text: notification.body_text,
    }

    // Add HTML if available
    if (notification.body_html) {
      emailPayload.html = notification.body_html
    }

    // Add recipient name if available
    if (notification.recipient_name) {
      emailPayload.to = [`${notification.recipient_name} <${notification.recipient_email}>`]
    }

    console.log('Sending email to:', notification.recipient_email)
    console.log('Subject:', notification.subject)

    // Send email via Resend
    const resendResponse = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${resendApiKey}`
      },
      body: JSON.stringify(emailPayload)
    })

    const resendData = await resendResponse.json()

    if (!resendResponse.ok) {
      console.error('Resend API error:', resendData)

      // Update notification with error
      await supabaseAdmin
        .from('notifications')
        .update({
          status: 'failed',
          error_message: resendData.message || 'Email sending failed',
          retry_count: notification.retry_count + 1,
          updated_at: new Date().toISOString()
        })
        .eq('id', notificationId)

      // Log the failure
      await supabaseAdmin.from('notification_logs').insert({
        notification_id: notificationId,
        user_id: notification.user_id,
        secret_id: notification.secret_id,
        contact_id: notification.contact_id,
        notification_type: notification.notification_type,
        recipient_email: notification.recipient_email,
        status: 'failed',
        error_message: resendData.message || 'Email sending failed',
        created_at: new Date().toISOString()
      })

      throw new Error(`Resend API error: ${resendData.message || 'Unknown error'}`)
    }

    console.log('Email sent successfully:', resendData.id)

    // Update notification status to sent
    const { error: updateError } = await supabaseAdmin
      .from('notifications')
      .update({
        status: 'sent',
        sent_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      })
      .eq('id', notificationId)

    if (updateError) {
      console.error('Failed to update notification status:', updateError)
    }

    // Log success
    await supabaseAdmin.from('notification_logs').insert({
      notification_id: notificationId,
      user_id: notification.user_id,
      secret_id: notification.secret_id,
      contact_id: notification.contact_id,
      notification_type: notification.notification_type,
      recipient_email: notification.recipient_email,
      status: 'sent',
      sent_at: new Date().toISOString(),
      created_at: new Date().toISOString()
    })

    return new Response(
      JSON.stringify({
        success: true,
        emailId: resendData.id,
        message: 'Email sent successfully'
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200
      }
    )

  } catch (error) {
    console.error('Error in send-email function:', error)

    return new Response(
      JSON.stringify({
        success: false,
        error: error.message
      }),
      {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    )
  }
})

# Email Notification System Setup Guide

## Overview
The LightKPR email notification system provides automated check-in reminders, missed check-in alerts, and emergency secret release notifications. This document explains how to set up and configure the system.

## Database Migration

### Step 1: Run Migration
Execute the migration in your Supabase SQL Editor:

```bash
supabase/migrations/005_create_notification_system.sql
```

This creates:
- **3 tables:** `notifications`, `notification_logs`, `scheduled_reminders`
- **2 enums:** `notification_type`, `notification_status`
- **6 database functions** for creating and processing notifications
- **Indexes** for performance
- **RLS policies** for security

---

## Supabase Configuration

### Step 2: Configure Site URL
Update the database setting for your site URL:

```sql
ALTER DATABASE postgres SET app.settings.site_url TO 'https://yourdomain.com';
```

Or for development:

```sql
ALTER DATABASE postgres SET app.settings.site_url TO 'http://localhost:5173';
```

---

## Email Service Setup

### Option 1: Supabase Auth Emails (Recommended for Start)

Supabase provides basic email sending via its Auth service. This is already configured for:
- Email confirmation
- Password reset
- Magic link authentication

**Limitations:**
- Limited customization
- Not suitable for high-volume notifications
- Rate limits apply

### Option 2: Custom SMTP Setup (Recommended for Production)

#### A. Using SendGrid

1. **Create SendGrid Account** (https://sendgrid.com)
2. **Create API Key**
3. **Verify Domain**
4. **Create Environment Variables:**

```env
SMTP_HOST=smtp.sendgrid.net
SMTP_PORT=587
SMTP_USER=apikey
SMTP_PASSWORD=your-sendgrid-api-key
SMTP_FROM=noreply@lightkpr.com
SMTP_FROM_NAME=LightKPR
```

5. **Integrate with Supabase Edge Function** (see below)

#### B. Using AWS SES

1. **Setup AWS SES Account**
2. **Verify Domain**
3. **Create IAM User with SES permissions**
4. **Configure credentials:**

```env
AWS_REGION=us-east-1
AWS_ACCESS_KEY_ID=your-access-key
AWS_SECRET_ACCESS_KEY=your-secret-key
SES_FROM_EMAIL=noreply@lightkpr.com
```

#### C. Using Resend (Modern Option)

1. **Create Resend Account** (https://resend.com)
2. **Get API Key**
3. **Set environment variable:**

```env
RESEND_API_KEY=your-resend-api-key
```

---

## Supabase Edge Function for Email Sending

Create a Supabase Edge Function to send emails:

### Step 3: Create Email Sender Edge Function

```typescript
// supabase/functions/send-email/index.ts

import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const RESEND_API_KEY = Deno.env.get('RESEND_API_KEY')

serve(async (req) => {
  try {
    const { notificationId } = await req.json()

    // Get notification details
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    )

    const { data: notification } = await supabase
      .from('notifications')
      .select('*')
      .eq('id', notificationId)
      .single()

    if (!notification) {
      throw new Error('Notification not found')
    }

    // Send email using Resend
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${RESEND_API_KEY}`
      },
      body: JSON.stringify({
        from: 'LightKPR <noreply@lightkpr.com>',
        to: [notification.recipient_email],
        subject: notification.subject,
        text: notification.body_text,
        html: notification.body_html
      })
    })

    const data = await res.json()

    if (res.ok) {
      // Update notification status
      await supabase
        .from('notifications')
        .update({
          status: 'sent',
          sent_at: new Date().toISOString()
        })
        .eq('id', notificationId)

      // Log success
      await supabase.from('notification_logs').insert({
        notification_id: notificationId,
        user_id: notification.user_id,
        secret_id: notification.secret_id,
        contact_id: notification.contact_id,
        notification_type: notification.notification_type,
        recipient_email: notification.recipient_email,
        status: 'sent',
        sent_at: new Date().toISOString()
      })

      return new Response(JSON.stringify({ success: true }), {
        headers: { 'Content-Type': 'application/json' }
      })
    } else {
      throw new Error(data.message || 'Failed to send email')
    }
  } catch (error) {
    return new Response(JSON.stringify({ error: error.message }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    })
  }
})
```

### Step 4: Deploy Edge Function

```bash
supabase functions deploy send-email
```

---

## Scheduled Jobs (Cron)

### Step 5: Enable pg_cron Extension

In Supabase SQL Editor:

```sql
CREATE EXTENSION IF NOT EXISTS pg_cron;
```

### Step 6: Schedule Check-in Reminder Job

Run every 6 hours to check for secrets needing reminders:

```sql
SELECT cron.schedule(
  'check-in-reminders',
  '0 */6 * * *', -- Every 6 hours
  $$
    SELECT check_secrets_needing_reminders();
  $$
);
```

### Step 7: Schedule Missed Check-in Alert Job

Run every hour to check for missed check-ins:

```sql
SELECT cron.schedule(
  'missed-check-in-alerts',
  '0 * * * *', -- Every hour
  $$
    SELECT check_missed_check_ins_and_alert();
  $$
);
```

### Step 8: Schedule Notification Processing Job

Process pending notifications every 5 minutes:

```sql
SELECT cron.schedule(
  'process-pending-notifications',
  '*/5 * * * *', -- Every 5 minutes
  $$
    SELECT process_pending_notifications();
  $$
);
```

### View Scheduled Jobs

```sql
SELECT * FROM cron.job;
```

### Remove a Job (if needed)

```sql
SELECT cron.unschedule('job-name');
```

---

## Testing

### Manual Testing

1. **Create a test notification:**

```sql
SELECT create_check_in_reminder(
  'secret-uuid-here',
  'user-uuid-here'
);
```

2. **Check pending notifications:**

```sql
SELECT * FROM notifications WHERE status = 'pending';
```

3. **Manually trigger processing:**

```sql
SELECT process_pending_notifications();
```

4. **View notification logs:**

```sql
SELECT * FROM notification_logs ORDER BY created_at DESC LIMIT 10;
```

### Testing from Application

Use the notification service functions:

```typescript
import {
  createCheckInReminder,
  triggerCheckInRemindersCheck
} from './lib/notifications';

// Create a test reminder
await createCheckInReminder(secretId, userId);

// Manually trigger the check (for testing)
const count = await triggerCheckInRemindersCheck();
console.log(`Created ${count} reminders`);
```

---

## Monitoring

### Check Notification Stats

```sql
-- Total notifications sent
SELECT COUNT(*) FROM notification_logs;

-- Notifications by status
SELECT status, COUNT(*)
FROM notification_logs
GROUP BY status;

-- Recent failures
SELECT * FROM notification_logs
WHERE status = 'failed'
ORDER BY created_at DESC
LIMIT 10;
```

### Set Up Alerts

Configure Supabase monitoring to alert on:
- High failure rate
- Email bounces
- Delivery delays

---

## Email Templates

### Current Templates

The system includes built-in templates for:

1. **Check-in Reminder** - Sent 24 hours before deadline
2. **Missed Check-in Alert** - Sent to contacts when user misses check-in
3. **Emergency Release** - Sent when secret shares are released
4. **Welcome Email** - Sent to new users

### Customizing Templates

Templates are defined in the database functions (`005_create_notification_system.sql`). To customize:

1. Update the function in SQL
2. Redeploy the migration
3. Test with a sample notification

Example:

```sql
CREATE OR REPLACE FUNCTION create_check_in_reminder(...)
RETURNS uuid AS $$
BEGIN
  -- Update body_text with your custom template
  INSERT INTO notifications (..., body_text) VALUES (
    ...,
    'Your custom email template here'
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
```

---

## Production Checklist

- [ ] Run migration 005 in production database
- [ ] Configure site URL setting
- [ ] Set up email service (SendGrid, SES, or Resend)
- [ ] Deploy send-email Edge Function
- [ ] Set Edge Function secrets (API keys)
- [ ] Enable pg_cron extension
- [ ] Schedule all 3 cron jobs
- [ ] Test notification creation
- [ ] Test email delivery
- [ ] Verify cron jobs are running
- [ ] Set up monitoring alerts
- [ ] Configure email DNS records (SPF, DKIM, DMARC)
- [ ] Test from production domain

---

## Troubleshooting

### Notifications not sending

1. Check pending notifications:
   ```sql
   SELECT * FROM notifications WHERE status = 'pending';
   ```

2. Check for errors:
   ```sql
   SELECT * FROM notifications WHERE status = 'failed';
   ```

3. Verify cron jobs are running:
   ```sql
   SELECT * FROM cron.job_run_details ORDER BY start_time DESC LIMIT 10;
   ```

### Emails not delivered

1. Check email service API keys
2. Verify domain is verified with email provider
3. Check spam folder
4. Review email service logs
5. Verify sender domain SPF/DKIM records

### Cron jobs not running

1. Verify pg_cron extension is enabled
2. Check job schedule syntax
3. Review Supabase logs
4. Verify database has necessary permissions

---

## Cost Estimation

### Email Services Pricing

- **SendGrid:** Free tier: 100 emails/day, Paid: $15/month for 50k emails
- **AWS SES:** $0.10 per 1,000 emails
- **Resend:** Free tier: 100 emails/day, Paid: $20/month for 50k emails

### Recommended for LightKPR

**Development:** Resend free tier
**Production:** Resend paid plan or AWS SES (depending on volume)

---

## Security Considerations

1. **Use service role key** only in Edge Functions (never client-side)
2. **Validate all inputs** before sending emails
3. **Rate limit** notification creation
4. **Monitor for abuse** (unusual spike in notifications)
5. **Encrypt sensitive data** in notification body
6. **Use RLS policies** to prevent unauthorized access
7. **Log all email sends** for audit trail

---

## Next Steps

After setting up the basic notification system:

1. Implement share assignment to contacts (currently shares aren't assigned)
2. Add HTML email templates with better styling
3. Implement notification preferences per contact
4. Add SMS notifications (optional)
5. Create admin dashboard to monitor notifications
6. Implement notification retry logic with exponential backoff
7. Add email open/click tracking (if needed)

---

**Last Updated:** 2025-11-17
**Version:** 1.0

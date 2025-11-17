# Supabase Edge Functions Deployment Guide

## Overview
This guide walks you through deploying the email notification Edge Functions to Supabase.

---

## Prerequisites

1. **Supabase CLI installed**
   ```bash
   npm install -g supabase
   ```

2. **Supabase project linked**
   ```bash
   supabase link --project-ref your-project-ref
   ```

3. **Resend account** (or alternative email service)
   - Sign up at https://resend.com
   - Verify your domain
   - Get your API key

---

## Step 1: Set Environment Variables

### In Supabase Dashboard

1. Go to **Project Settings** → **Edge Functions**
2. Add these secrets:

```bash
RESEND_API_KEY=your-resend-api-key-here
EMAIL_FROM=LightKPR <noreply@yourdomain.com>
```

### Or via CLI

```bash
supabase secrets set RESEND_API_KEY=your-resend-api-key
supabase secrets set EMAIL_FROM="LightKPR <noreply@yourdomain.com>"
```

---

## Step 2: Deploy Edge Functions

### Deploy send-email function

```bash
supabase functions deploy send-email
```

### Deploy process-notifications function

```bash
supabase functions deploy process-notifications
```

### Deploy both at once

```bash
supabase functions deploy
```

---

## Step 3: Test Edge Functions

### Test send-email function

Create a test notification first:

```sql
-- In Supabase SQL Editor
INSERT INTO notifications (
  notification_type,
  recipient_email,
  subject,
  body_text,
  status,
  scheduled_for
) VALUES (
  'check_in_reminder',
  'your-test-email@example.com',
  'Test Email from LightKPR',
  'This is a test email to verify the notification system is working.',
  'pending',
  now()
) RETURNING id;
```

Then test via curl:

```bash
# Get the notification ID from the query above
curl -X POST 'https://your-project-ref.supabase.co/functions/v1/send-email' \
  -H "Authorization: Bearer YOUR_SUPABASE_ANON_KEY" \
  -H "Content-Type: application/json" \
  -d '{"notificationId": "notification-id-here"}'
```

### Test process-notifications function

```bash
curl -X POST 'https://your-project-ref.supabase.co/functions/v1/process-notifications' \
  -H "Authorization: Bearer YOUR_SUPABASE_ANON_KEY"
```

---

## Step 4: Set Up Cron Jobs

Now configure Supabase to automatically call the process-notifications function.

### Option A: Using Supabase Dashboard

1. Go to **Database** → **Cron Jobs** (requires pg_cron extension)
2. Enable pg_cron if not already enabled
3. Create cron job to call Edge Function

### Option B: Using SQL

```sql
-- Enable pg_cron extension
CREATE EXTENSION IF NOT EXISTS pg_cron;

-- Create a function to call the Edge Function
CREATE OR REPLACE FUNCTION trigger_process_notifications()
RETURNS void AS $$
DECLARE
  function_url text;
  response text;
BEGIN
  -- Get the Edge Function URL
  function_url := current_setting('app.settings.supabase_url', true) || '/functions/v1/process-notifications';

  -- Call the Edge Function using HTTP request
  -- Note: This requires the http extension
  PERFORM * FROM http((
    'POST',
    function_url,
    ARRAY[http_header('Authorization', 'Bearer ' || current_setting('app.settings.service_role_key', true))],
    'application/json',
    '{}'
  )::http_request);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Schedule to run every 5 minutes
SELECT cron.schedule(
  'process-pending-notifications',
  '*/5 * * * *', -- Every 5 minutes
  $$SELECT trigger_process_notifications();$$
);
```

### Option C: Using External Cron (Recommended)

If pg_cron + http extension is not available, use an external cron service:

**Using GitHub Actions (Free):**

Create `.github/workflows/process-notifications.yml`:

```yaml
name: Process Notifications

on:
  schedule:
    - cron: '*/5 * * * *' # Every 5 minutes
  workflow_dispatch: # Allow manual trigger

jobs:
  process:
    runs-on: ubuntu-latest
    steps:
      - name: Call process-notifications function
        run: |
          curl -X POST "${{ secrets.SUPABASE_URL }}/functions/v1/process-notifications" \
            -H "Authorization: Bearer ${{ secrets.SUPABASE_SERVICE_ROLE_KEY }}"
```

Add secrets to GitHub repo:
- `SUPABASE_URL`
- `SUPABASE_SERVICE_ROLE_KEY`

**Using cron-job.org (Free):**

1. Go to https://cron-job.org
2. Create account
3. Create new cron job:
   - URL: `https://your-project-ref.supabase.co/functions/v1/process-notifications`
   - Schedule: Every 5 minutes
   - Add Authorization header: `Bearer YOUR_SERVICE_ROLE_KEY`

**Using Vercel Cron (if using Vercel):**

Create `vercel.json`:

```json
{
  "crons": [{
    "path": "/api/process-notifications",
    "schedule": "*/5 * * * *"
  }]
}
```

Create `api/process-notifications.ts`:

```typescript
export default async function handler(req, res) {
  const response = await fetch(
    `${process.env.SUPABASE_URL}/functions/v1/process-notifications`,
    {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${process.env.SUPABASE_SERVICE_ROLE_KEY}`
      }
    }
  );

  const data = await response.json();
  res.status(200).json(data);
}
```

---

## Step 5: Schedule Additional Notification Jobs

### Check-in Reminders (Every 6 hours)

```sql
SELECT cron.schedule(
  'check-in-reminders',
  '0 */6 * * *', -- Every 6 hours at minute 0
  $$SELECT check_secrets_needing_reminders();$$
);
```

### Missed Check-in Alerts (Every hour)

```sql
SELECT cron.schedule(
  'missed-check-in-alerts',
  '0 * * * *', -- Every hour at minute 0
  $$SELECT check_missed_check_ins_and_alert();$$
);
```

---

## Step 6: Verify Deployment

### Check Function Logs

```bash
# View logs for send-email
supabase functions logs send-email

# View logs for process-notifications
supabase functions logs process-notifications

# Follow logs in real-time
supabase functions logs send-email --follow
```

### Check Cron Jobs

```sql
-- View all cron jobs
SELECT * FROM cron.job;

-- View recent cron job runs
SELECT * FROM cron.job_run_details
ORDER BY start_time DESC
LIMIT 10;

-- Check for errors
SELECT * FROM cron.job_run_details
WHERE status = 'failed'
ORDER BY start_time DESC
LIMIT 10;
```

### Monitor Notifications

```sql
-- Check pending notifications
SELECT COUNT(*) FROM notifications WHERE status = 'pending';

-- Check recent sends
SELECT * FROM notification_logs
ORDER BY created_at DESC
LIMIT 10;

-- Check failures
SELECT * FROM notifications
WHERE status = 'failed'
ORDER BY updated_at DESC
LIMIT 10;
```

---

## Troubleshooting

### Edge Function not deploying

```bash
# Check Supabase CLI version
supabase --version

# Update CLI
npm install -g supabase@latest

# Re-link project
supabase link --project-ref your-project-ref

# Try deploying again
supabase functions deploy send-email --debug
```

### Emails not sending

1. **Check Resend API key:**
   ```bash
   supabase secrets list
   ```

2. **Verify domain with Resend:**
   - Go to Resend dashboard
   - Check domain verification status
   - Add SPF, DKIM, DMARC records

3. **Check Edge Function logs:**
   ```bash
   supabase functions logs send-email
   ```

4. **Test Resend API directly:**
   ```bash
   curl -X POST 'https://api.resend.com/emails' \
     -H "Authorization: Bearer YOUR_RESEND_KEY" \
     -H "Content-Type: application/json" \
     -d '{
       "from": "noreply@yourdomain.com",
       "to": ["test@example.com"],
       "subject": "Test",
       "text": "Test"
     }'
   ```

### Cron jobs not running

1. **Verify pg_cron is enabled:**
   ```sql
   SELECT * FROM pg_extension WHERE extname = 'pg_cron';
   ```

2. **Check cron job status:**
   ```sql
   SELECT * FROM cron.job WHERE jobname = 'process-pending-notifications';
   ```

3. **Manually trigger job:**
   ```sql
   SELECT cron.schedule_in_database('test-run', '* * * * *', $$SELECT 1$$, 'postgres', 'postgres', true);
   SELECT cron.unschedule('test-run');
   ```

### Function timeout

If processing takes > 10 seconds (Supabase limit):

1. Reduce batch size in process-notifications
2. Process in smaller chunks
3. Consider using Supabase Realtime for instant processing

---

## DNS Configuration for Email

To avoid emails going to spam, configure these DNS records:

### SPF Record
```
Type: TXT
Name: @
Value: v=spf1 include:_spf.resend.com ~all
```

### DKIM Record
(Provided by Resend after domain verification)

### DMARC Record
```
Type: TXT
Name: _dmarc
Value: v=DMARC1; p=none; rua=mailto:dmarc@yourdomain.com
```

---

## Monitoring & Alerts

### Set up monitoring

1. **Supabase Dashboard:**
   - Monitor Edge Function invocations
   - Track error rates
   - View logs

2. **Resend Dashboard:**
   - Monitor email delivery rates
   - Track bounces and complaints
   - View email logs

3. **Custom Alerts:**
   Create a monitoring function:

```sql
CREATE OR REPLACE FUNCTION check_notification_health()
RETURNS void AS $$
DECLARE
  failed_count integer;
  pending_old integer;
BEGIN
  -- Check for high failure rate
  SELECT COUNT(*) INTO failed_count
  FROM notification_logs
  WHERE created_at > now() - interval '1 hour'
  AND status = 'failed';

  IF failed_count > 10 THEN
    -- Alert! High failure rate
    -- Send alert to admin
    RAISE NOTICE 'Alert: % failed notifications in the last hour', failed_count;
  END IF;

  -- Check for stuck pending notifications
  SELECT COUNT(*) INTO pending_old
  FROM notifications
  WHERE status = 'pending'
  AND created_at < now() - interval '1 hour';

  IF pending_old > 0 THEN
    -- Alert! Notifications stuck
    RAISE NOTICE 'Alert: % notifications pending for over 1 hour', pending_old;
  END IF;
END;
$$ LANGUAGE plpgsql;

-- Schedule health check every 15 minutes
SELECT cron.schedule(
  'notification-health-check',
  '*/15 * * * *',
  $$SELECT check_notification_health();$$
);
```

---

## Cost Estimation

### Resend Pricing
- **Free tier:** 100 emails/day, 3,000/month
- **Paid:** $20/month for 50,000 emails

### Supabase Edge Functions
- **Free tier:** 500,000 invocations/month
- **Pro:** $25/month for 2 million invocations

### Estimated costs for LightKPR:

**100 active users:**
- Check-in reminders: ~3,000/month
- Missed alerts: ~300/month
- Total: ~3,300 emails/month
- **Cost:** Free tier sufficient

**1,000 active users:**
- Check-in reminders: ~30,000/month
- Missed alerts: ~3,000/month
- Total: ~33,000 emails/month
- **Cost:** $20/month (Resend)

**10,000 active users:**
- Check-in reminders: ~300,000/month
- Missed alerts: ~30,000/month
- Total: ~330,000 emails/month
- **Cost:** $60-80/month (Resend + Supabase)

---

## Production Checklist

- [ ] Deploy send-email Edge Function
- [ ] Deploy process-notifications Edge Function
- [ ] Set RESEND_API_KEY secret
- [ ] Set EMAIL_FROM secret
- [ ] Test send-email function
- [ ] Test process-notifications function
- [ ] Set up cron job for notification processing
- [ ] Set up cron job for check-in reminders
- [ ] Set up cron job for missed check-in alerts
- [ ] Configure DNS records (SPF, DKIM, DMARC)
- [ ] Verify domain with Resend
- [ ] Test end-to-end flow
- [ ] Set up monitoring
- [ ] Set up alerts
- [ ] Document runbook for incidents

---

## Next Steps

After deployment:

1. Test with real user accounts
2. Monitor delivery rates
3. Adjust cron schedules if needed
4. Implement retry logic improvements
5. Add HTML email templates
6. Set up A/B testing for email content

---

**Last Updated:** 2025-11-17
**Version:** 1.0

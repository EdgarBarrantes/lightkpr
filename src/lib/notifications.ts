import { supabase } from '../config/supabase';

export type NotificationType =
  | 'check_in_reminder'
  | 'missed_check_in_alert'
  | 'emergency_release'
  | 'welcome_email'
  | 'share_delivered'
  | 'contact_added';

export type NotificationStatus =
  | 'pending'
  | 'sent'
  | 'delivered'
  | 'failed'
  | 'bounced';

export interface Notification {
  id: string;
  user_id?: string;
  secret_id?: string;
  contact_id?: string;
  notification_type: NotificationType;
  recipient_email: string;
  recipient_name?: string;
  subject: string;
  body_text: string;
  body_html?: string;
  status: NotificationStatus;
  scheduled_for: string;
  sent_at?: string;
  delivered_at?: string;
  error_message?: string;
  retry_count: number;
  max_retries: number;
  created_at: string;
  updated_at: string;
}

export interface NotificationLog {
  id: string;
  notification_id?: string;
  user_id?: string;
  secret_id?: string;
  contact_id?: string;
  notification_type: NotificationType;
  recipient_email: string;
  status: NotificationStatus;
  sent_at?: string;
  error_message?: string;
  created_at: string;
}

/**
 * Create a check-in reminder notification
 */
export async function createCheckInReminder(
  secretId: string,
  userId: string
): Promise<string | null> {
  try {
    const { data, error } = await supabase.rpc('create_check_in_reminder', {
      p_secret_id: secretId,
      p_user_id: userId
    });

    if (error) throw error;
    return data;
  } catch (error) {
    console.error('Error creating check-in reminder:', error);
    return null;
  }
}

/**
 * Create missed check-in alert for a contact
 */
export async function createMissedCheckInAlert(
  secretId: string,
  contactId: string
): Promise<string | null> {
  try {
    const { data, error } = await supabase.rpc('create_missed_check_in_alert', {
      p_secret_id: secretId,
      p_contact_id: contactId
    });

    if (error) throw error;
    return data;
  } catch (error) {
    console.error('Error creating missed check-in alert:', error);
    return null;
  }
}

/**
 * Create emergency release notification
 */
export async function createEmergencyReleaseNotification(
  secretId: string,
  contactId: string,
  shareData: string
): Promise<string | null> {
  try {
    const { data, error } = await supabase.rpc('create_emergency_release_notification', {
      p_secret_id: secretId,
      p_contact_id: contactId,
      p_share_data: shareData
    });

    if (error) throw error;
    return data;
  } catch (error) {
    console.error('Error creating emergency release notification:', error);
    return null;
  }
}

/**
 * Get pending notifications for the current user
 */
export async function getPendingNotifications(userId: string): Promise<Notification[]> {
  try {
    const { data, error } = await supabase
      .from('notifications')
      .select('*')
      .eq('user_id', userId)
      .eq('status', 'pending')
      .order('scheduled_for', { ascending: true });

    if (error) throw error;
    return data || [];
  } catch (error) {
    console.error('Error fetching pending notifications:', error);
    return [];
  }
}

/**
 * Get notification logs for a user
 */
export async function getNotificationLogs(
  userId: string,
  limit: number = 50
): Promise<NotificationLog[]> {
  try {
    const { data, error } = await supabase
      .from('notification_logs')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(limit);

    if (error) throw error;
    return data || [];
  } catch (error) {
    console.error('Error fetching notification logs:', error);
    return [];
  }
}

/**
 * Get notification logs for a specific secret
 */
export async function getSecretNotificationLogs(secretId: string): Promise<NotificationLog[]> {
  try {
    const { data, error } = await supabase
      .from('notification_logs')
      .select('*')
      .eq('secret_id', secretId)
      .order('created_at', { ascending: false });

    if (error) throw error;
    return data || [];
  } catch (error) {
    console.error('Error fetching secret notification logs:', error);
    return [];
  }
}

/**
 * Cancel a pending notification
 */
export async function cancelNotification(notificationId: string): Promise<boolean> {
  try {
    const { error } = await supabase
      .from('notifications')
      .update({ status: 'failed', error_message: 'Cancelled by user' })
      .eq('id', notificationId)
      .eq('status', 'pending');

    if (error) throw error;
    return true;
  } catch (error) {
    console.error('Error cancelling notification:', error);
    return false;
  }
}

/**
 * Manually trigger check-in reminders check (for testing)
 */
export async function triggerCheckInRemindersCheck(): Promise<number> {
  try {
    const { data, error } = await supabase.rpc('check_secrets_needing_reminders');

    if (error) throw error;
    return data || 0;
  } catch (error) {
    console.error('Error triggering check-in reminders:', error);
    return 0;
  }
}

/**
 * Manually trigger missed check-in alerts (for testing)
 */
export async function triggerMissedCheckInAlerts(): Promise<number> {
  try {
    const { data, error } = await supabase.rpc('check_missed_check_ins_and_alert');

    if (error) throw error;
    return data || 0;
  } catch (error) {
    console.error('Error triggering missed check-in alerts:', error);
    return 0;
  }
}

/**
 * Get notification statistics for a user
 */
export async function getNotificationStats(userId: string) {
  try {
    const { data, error } = await supabase
      .from('notification_logs')
      .select('notification_type, status')
      .eq('user_id', userId);

    if (error) throw error;

    const stats = {
      total: data?.length || 0,
      sent: data?.filter(n => n.status === 'sent' || n.status === 'delivered').length || 0,
      failed: data?.filter(n => n.status === 'failed' || n.status === 'bounced').length || 0,
      byType: {} as Record<NotificationType, number>
    };

    // Count by type
    data?.forEach(notification => {
      const type = notification.notification_type as NotificationType;
      stats.byType[type] = (stats.byType[type] || 0) + 1;
    });

    return stats;
  } catch (error) {
    console.error('Error fetching notification stats:', error);
    return {
      total: 0,
      sent: 0,
      failed: 0,
      byType: {} as Record<NotificationType, number>
    };
  }
}

/**
 * Create a custom notification
 */
export async function createCustomNotification(
  recipientEmail: string,
  subject: string,
  bodyText: string,
  options?: {
    recipientName?: string;
    bodyHtml?: string;
    userId?: string;
    secretId?: string;
    contactId?: string;
    scheduledFor?: Date;
  }
): Promise<string | null> {
  try {
    const { data, error } = await supabase
      .from('notifications')
      .insert({
        user_id: options?.userId,
        secret_id: options?.secretId,
        contact_id: options?.contactId,
        notification_type: 'welcome_email',
        recipient_email: recipientEmail,
        recipient_name: options?.recipientName,
        subject,
        body_text: bodyText,
        body_html: options?.bodyHtml,
        scheduled_for: options?.scheduledFor?.toISOString() || new Date().toISOString(),
        status: 'pending'
      })
      .select('id')
      .single();

    if (error) throw error;
    return data.id;
  } catch (error) {
    console.error('Error creating custom notification:', error);
    return null;
  }
}

/**
 * Send welcome email to new user
 */
export async function sendWelcomeEmail(userId: string, email: string, name?: string): Promise<void> {
  const subject = 'Welcome to LightKPR - Protect What Matters Most';
  const bodyText = `Welcome to LightKPR!

Thank you for choosing LightKPR to protect your digital legacy and important information.

With LightKPR, you can:
- Securely store encrypted secrets using Shamir's Secret Sharing
- Set up wellness check-ins to ensure your secrets are released when needed
- Designate trusted contacts to receive secret shares
- Rest easy knowing your loved ones will have access when it matters

Getting Started:
1. Create your first protected secret
2. Add trusted contacts who will receive shares
3. Set up your check-in schedule
4. Distribute secret shares to your contacts

Visit your dashboard: ${process.env.VITE_SITE_URL || 'https://lightkpr.com'}/beacons

If you have any questions, our support team is here to help.

Best regards,
The LightKPR Team`;

  await createCustomNotification(email, subject, bodyText, {
    recipientName: name,
    userId
  });
}

import { supabase } from '../config/supabase';

export type NotificationType =
  | 'check_in_reminder'
  | 'missed_check_in_alert'
  | 'grace_period_warning'
  | 'emergency_release'
  | 'welcome_email'
  | 'share_delivered'
  | 'contact_added';

export type NotificationStatus = 'pending' | 'sent' | 'delivered' | 'failed' | 'bounced';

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

/** Pending notifications for the current user (reminders, warnings, share deliveries). */
export async function getPendingNotifications(userId: string): Promise<Notification[]> {
  const { data, error } = await supabase
    .from('notifications')
    .select('*')
    .eq('user_id', userId)
    .eq('status', 'pending')
    .order('scheduled_for', { ascending: true });
  if (error) {
    console.error('Error fetching pending notifications:', error);
    return [];
  }
  return data || [];
}

export async function getNotificationLogs(userId: string, limit = 50): Promise<NotificationLog[]> {
  const { data, error } = await supabase
    .from('notification_logs')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(limit);
  if (error) {
    console.error('Error fetching notification logs:', error);
    return [];
  }
  return data || [];
}

export async function getSecretNotificationLogs(secretId: string): Promise<NotificationLog[]> {
  const { data, error } = await supabase
    .from('notification_logs')
    .select('*')
    .eq('secret_id', secretId)
    .order('created_at', { ascending: false });
  if (error) {
    console.error('Error fetching secret notification logs:', error);
    return [];
  }
  return data || [];
}

/** Cancels one of the caller's own pending notifications. */
export async function cancelNotification(notificationId: string): Promise<boolean> {
  const { error } = await supabase
    .from('notifications')
    .update({ status: 'failed', error_message: 'Cancelled by user' })
    .eq('id', notificationId)
    .eq('status', 'pending');
  if (error) {
    console.error('Error cancelling notification:', error);
    return false;
  }
  return true;
}

export async function getNotificationStats(userId: string) {
  const { data, error } = await supabase.from('notification_logs').select('notification_type, status').eq('user_id', userId);
  const empty = { total: 0, sent: 0, failed: 0, byType: {} as Record<NotificationType, number> };
  if (error) {
    console.error('Error fetching notification stats:', error);
    return empty;
  }
  const stats = { ...empty, byType: {} as Record<NotificationType, number> };
  for (const n of data || []) {
    stats.total += 1;
    if (n.status === 'sent' || n.status === 'delivered') stats.sent += 1;
    if (n.status === 'failed' || n.status === 'bounced') stats.failed += 1;
    const type = n.notification_type as NotificationType;
    stats.byType[type] = (stats.byType[type] || 0) + 1;
  }
  return stats;
}

/**
 * Queues the welcome email. Row Level Security only allows a user to queue mail addressed
 * to their own account email; everything else is created by server-side functions.
 */
export async function sendWelcomeEmail(userId: string, email: string, name?: string): Promise<void> {
  const siteUrl = import.meta.env.VITE_SITE_URL || 'https://lightkpr.com';
  const bodyText = `Welcome to LightKPR!

Thank you for choosing LightKPR to protect your digital legacy and important information.

Getting started:
1. Create your first beacon
2. Add trusted contacts who will receive shares
3. Set up your check-in schedule
4. Distribute beacon shares to your contacts

Visit your dashboard: ${siteUrl}/beacons

Best regards,
The LightKPR Team`;

  const { error } = await supabase.from('notifications').insert({
    user_id: userId,
    notification_type: 'welcome_email',
    recipient_email: email,
    recipient_name: name,
    subject: 'Welcome to LightKPR - Protect What Matters Most',
    body_text: bodyText,
    scheduled_for: new Date().toISOString(),
    status: 'pending',
  });
  if (error) {
    console.error('Error queueing welcome email:', error);
  }
}

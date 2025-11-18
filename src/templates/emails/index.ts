/**
 * Email Templates
 *
 * Professional HTML email templates for LightKPR notifications
 * All templates use responsive design and work across email clients
 */

export { generateBaseEmailTemplate } from './baseTemplate';
export { generateWelcomeEmail } from './welcomeEmail';
export { generateCheckInReminderEmail } from './checkInReminderEmail';
export { generateGracePeriodWarningEmail } from './gracePeriodWarningEmail';
export { generateSecretShareEmail } from './secretShareEmail';

// Email template types
export interface EmailTemplate {
  html: string;
  subject: string;
  preheader?: string;
}

// Helper function to create email template object
export function createEmailTemplate(
  html: string,
  subject: string,
  preheader?: string
): EmailTemplate {
  return {
    html,
    subject,
    preheader
  };
}

import { generateBaseEmailTemplate } from './baseTemplate';

interface GracePeriodWarningEmailProps {
  userName: string;
  beaconDescription: string;
  gracePeriodEndDate: string;
  daysRemaining: number;
  checkInUrl: string;
}

export function generateGracePeriodWarningEmail({
  userName,
  beaconDescription,
  gracePeriodEndDate,
  daysRemaining,
  checkInUrl
}: GracePeriodWarningEmailProps): string {
  const content = `
    <h1>🚨 Grace Period Warning</h1>

    <p>Hi ${userName},</p>

    <p>
      <strong>URGENT:</strong> You missed the check-in for your beacon <strong>"${beaconDescription}"</strong>
      and are now in the grace period.
    </p>

    <div class="alert">
      <p><strong>⚠️ Action Required</strong></p>
      <p>
        Grace period ends: <strong>${gracePeriodEndDate}</strong><br>
        Time remaining: <strong>${daysRemaining} day${daysRemaining !== 1 ? 's' : ''}</strong>
      </p>
    </div>

    <center>
      <a href="${checkInUrl}" class="button" style="background-color: #dc2626;">Check In Immediately</a>
    </center>

    <h2>What Happens Next?</h2>

    <p>
      If you do not check in before the grace period expires:
    </p>

    <ol style="color: #4b5563; font-size: 16px; line-height: 24px; margin: 0 0 16px 20px;">
      <li style="margin-bottom: 8px; color: #991b1b;">
        <strong>Automatic Release Triggers:</strong> Your beacon will be considered inactive
      </li>
      <li style="margin-bottom: 8px; color: #991b1b;">
        <strong>Shares Distributed:</strong> Encrypted shares will be sent to all designated recipients
      </li>
      <li style="color: #991b1b;">
        <strong>Irreversible Action:</strong> Once released, the process cannot be stopped
      </li>
    </ol>

    <div class="info">
      <p><strong>ℹ️ This Is Not a False Alarm</strong></p>
      <p>
        If you're receiving this email and you're active, please check in immediately
        to prevent unintended release of your beacon.
      </p>
    </div>

    <h2>Having Trouble?</h2>

    <p>If you're unable to access your account:</p>
    <ul style="color: #4b5563; font-size: 16px; line-height: 24px; margin: 0 0 16px 20px;">
      <li><a href="https://lightkpr.com/forgot-password">Reset your password</a></li>
      <li>Contact support immediately</li>
      <li>Check your spam folder for previous reminders</li>
    </ul>

    <div style="background-color: #fef2f2; padding: 16px; margin: 24px 0; border-radius: 4px; border-left: 4px solid #dc2626;">
      <p style="color: #991b1b; margin: 0; font-size: 14px;">
        <strong>Remember:</strong> The grace period is your final safety net.
        This is your last chance to check in before automatic release.
      </p>
    </div>

    <p style="margin-top: 32px; color: #991b1b; font-weight: 600;">
      Please act now to prevent automatic release.
    </p>

    <p>
      Regards,<br>
      <strong>The LightKPR Security Team</strong>
    </p>
  `;

  return generateBaseEmailTemplate({
    title: '🚨 URGENT: Grace Period Warning - LightKPR',
    preheader: `Only ${daysRemaining} day${daysRemaining !== 1 ? 's' : ''} left before automatic release of "${beaconDescription}"`,
    content
  });
}

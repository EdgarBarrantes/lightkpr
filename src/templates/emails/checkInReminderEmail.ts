import { generateBaseEmailTemplate } from './baseTemplate';

interface CheckInReminderEmailProps {
  userName: string;
  beaconDescription: string;
  dueDate: string;
  checkInUrl: string;
}

export function generateCheckInReminderEmail({
  userName,
  beaconDescription,
  dueDate,
  checkInUrl
}: CheckInReminderEmailProps): string {
  const content = `
    <h1>⏰ Check-In Reminder</h1>

    <p>Hi ${userName},</p>

    <p>
      This is a friendly reminder that your beacon <strong>"${beaconDescription}"</strong>
      requires a check-in.
    </p>

    <div class="info">
      <p><strong>📅 Check-in Due: ${dueDate}</strong></p>
      <p>
        Regular check-ins confirm you're active and prevent automatic release
        of your beacon's contents to your designated recipients.
      </p>
    </div>

    <center>
      <a href="${checkInUrl}" class="button">Check In Now</a>
    </center>

    <h2>What Happens If You Don't Check In?</h2>

    <p>If you miss this check-in:</p>
    <ol style="color: #4b5563; font-size: 16px; line-height: 24px; margin: 0 0 16px 20px;">
      <li style="margin-bottom: 8px;">
        <strong>Grace Period Starts:</strong> You'll have additional time to check in
      </li>
      <li style="margin-bottom: 8px;">
        <strong>Warning Email:</strong> We'll send another reminder before taking action
      </li>
      <li>
        <strong>Automatic Release:</strong> If grace period expires, your beacon shares
        will be distributed to your trusted recipients
      </li>
    </ol>

    <div class="alert">
      <p><strong>⚠️ Important</strong></p>
      <p>
        This is an automated security measure to ensure your information reaches
        the right people if you're unable to respond.
      </p>
    </div>

    <h2>Quick Actions</h2>

    <p>You can also:</p>
    <ul style="color: #4b5563; font-size: 16px; line-height: 24px; margin: 0 0 16px 20px;">
      <li><a href="https://lightkpr.com/beacons">View all your beacons</a></li>
      <li><a href="https://lightkpr.com/account">Update check-in frequency</a></li>
      <li><a href="https://lightkpr.com/notifications">Manage notification settings</a></li>
    </ul>

    <p style="margin-top: 32px;">
      Stay secure,<br>
      <strong>The LightKPR Team</strong>
    </p>
  `;

  return generateBaseEmailTemplate({
    title: 'Check-In Required - LightKPR',
    preheader: `Your beacon "${beaconDescription}" requires a check-in by ${dueDate}`,
    content
  });
}

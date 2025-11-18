import { generateBaseEmailTemplate } from './baseTemplate';

interface SecretShareEmailProps {
  recipientName: string;
  ownerName: string;
  beaconDescription: string;
  shareData: string;
  shareNumber: number;
  totalShares: number;
  threshold: number;
  reconstructionUrl: string;
}

export function generateSecretShareEmail({
  recipientName,
  ownerName,
  beaconDescription,
  shareData,
  shareNumber,
  totalShares,
  threshold,
  reconstructionUrl
}: SecretShareEmailProps): string {
  const content = `
    <h1>🔐 Secret Share Received</h1>

    <p>Hi ${recipientName},</p>

    <p>
      You are receiving this email because <strong>${ownerName}</strong> has designated you
      as a trusted recipient for their beacon: <strong>"${beaconDescription}"</strong>
    </p>

    <div class="alert">
      <p><strong>⚠️ Important Notice</strong></p>
      <p>
        This beacon was automatically released because ${ownerName} did not check in
        within the required timeframe. This could indicate they are unable to respond.
      </p>
    </div>

    <h2>Your Secret Share</h2>

    <div style="background-color: #f9fafb; padding: 20px; margin: 20px 0; border-radius: 6px; border: 2px solid #e5e7eb;">
      <p style="color: #6b7280; font-size: 14px; margin: 0 0 8px 0;">
        Share ${shareNumber} of ${totalShares}
      </p>
      <p style="font-family: 'Courier New', monospace; font-size: 14px; color: #111827; word-break: break-all; background-color: #ffffff; padding: 12px; border-radius: 4px; margin: 0;">
        ${shareData}
      </p>
    </div>

    <div class="info">
      <p><strong>🔒 How Shamir's Secret Sharing Works</strong></p>
      <p>
        This beacon uses cryptographic secret splitting. You hold 1 of ${totalShares} shares.
        <strong>${threshold} shares are required</strong> to reconstruct the original secret.
        No single person can access the information alone.
      </p>
    </div>

    <h2>Next Steps</h2>

    <ol style="color: #4b5563; font-size: 16px; line-height: 24px; margin: 0 0 16px 20px;">
      <li style="margin-bottom: 8px;">
        <strong>Contact Other Recipients:</strong> Reach out to the other ${totalShares - 1} recipients
      </li>
      <li style="margin-bottom: 8px;">
        <strong>Gather ${threshold} Shares:</strong> Collect at least ${threshold} shares total
      </li>
      <li style="margin-bottom: 8px;">
        <strong>Reconstruct the Secret:</strong> Use our secure reconstruction tool
      </li>
      <li>
        <strong>Access the Information:</strong> View ${ownerName}'s protected message
      </li>
    </ol>

    <center>
      <a href="${reconstructionUrl}" class="button">Reconstruct Secret</a>
    </center>

    <h2>Important Security Notes</h2>

    <ul style="color: #4b5563; font-size: 16px; line-height: 24px; margin: 0 0 16px 20px;">
      <li><strong>Keep this share secure:</strong> Treat it like a password</li>
      <li><strong>Don't share publicly:</strong> Only share with other designated recipients</li>
      <li><strong>Verify identity:</strong> Confirm you're communicating with the right people</li>
      <li><strong>Act responsibly:</strong> This information was entrusted to you</li>
    </ul>

    <div style="background-color: #eff6ff; padding: 16px; margin: 24px 0; border-radius: 4px; border-left: 4px solid #2563eb;">
      <p style="color: #1e40af; margin: 0; font-size: 14px;">
        <strong>Remember:</strong> ${ownerName} trusted you with this responsibility.
        Please handle this information with care and respect their wishes.
      </p>
    </div>

    <p style="margin-top: 32px;">
      If you believe you received this in error or have questions, please contact us immediately.
    </p>

    <p>
      Regards,<br>
      <strong>The LightKPR Team</strong>
    </p>
  `;

  return generateBaseEmailTemplate({
    title: 'Secret Share Received - LightKPR',
    preheader: `You've received a secret share from ${ownerName} for "${beaconDescription}"`,
    content
  });
}

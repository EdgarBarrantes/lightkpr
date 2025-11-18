import { generateBaseEmailTemplate } from './baseTemplate';

interface WelcomeEmailProps {
  userName: string;
  email: string;
}

export function generateWelcomeEmail({ userName, email }: WelcomeEmailProps): string {
  const content = `
    <h1>Welcome to LightKPR! 🎉</h1>

    <p>Hi ${userName || 'there'},</p>

    <p>
      Thank you for joining LightKPR, the secure platform for protecting your digital legacy
      and ensuring your important information reaches the right people when it matters most.
    </p>

    <div class="success">
      <p><strong>✓ Your account is now active!</strong></p>
      <p>Email: ${email}</p>
    </div>

    <h2>What's Next?</h2>

    <p>Here's how to get started:</p>

    <ol style="color: #4b5563; font-size: 16px; line-height: 24px; margin: 0 0 16px 20px;">
      <li style="margin-bottom: 8px;"><strong>Create Your First Beacon:</strong> Store passwords, recovery keys, or important documents</li>
      <li style="margin-bottom: 8px;"><strong>Choose Recipients:</strong> Select trusted contacts who will receive encrypted shares</li>
      <li style="margin-bottom: 8px;"><strong>Set Check-in Schedule:</strong> Configure how often you'll confirm you're active</li>
      <li><strong>Relax:</strong> Your legacy is protected with bank-grade encryption</li>
    </ol>

    <center>
      <a href="https://lightkpr.com/beacons/new" class="button">Create Your First Beacon</a>
    </center>

    <div class="info">
      <p><strong>🔒 Your Security Matters</strong></p>
      <p>
        All your secrets are encrypted client-side using AES-256-GCM before reaching our servers.
        We use Shamir's Secret Sharing to split your data, ensuring no single person can access it alone.
      </p>
    </div>

    <h2>Need Help?</h2>

    <p>Check out our resources:</p>
    <ul style="color: #4b5563; font-size: 16px; line-height: 24px; margin: 0 0 16px 20px;">
      <li><a href="https://lightkpr.com/how-it-works">How It Works</a> - Understand the technology</li>
      <li><a href="https://lightkpr.com/faq">FAQ</a> - Common questions answered</li>
      <li><a href="https://github.com/edgarbarrantes/lightkpr">Documentation</a> - Detailed guides</li>
    </ul>

    <p>
      If you have any questions, feel free to reach out to our support team.
    </p>

    <p style="margin-top: 32px;">
      Best regards,<br>
      <strong>The LightKPR Team</strong>
    </p>
  `;

  return generateBaseEmailTemplate({
    title: 'Welcome to LightKPR',
    preheader: 'Your account is ready. Start protecting your digital legacy today.',
    content
  });
}

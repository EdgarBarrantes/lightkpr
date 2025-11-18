/**
 * Base email template with LightKPR branding
 * All email templates should use this as the wrapper
 */

interface BaseTemplateProps {
  title: string;
  preheader?: string;
  content: string;
}

export function generateBaseEmailTemplate({
  title,
  preheader = '',
  content
}: BaseTemplateProps): string {
  return `
<!DOCTYPE html>
<html lang="en" xmlns="http://www.w3.org/1999/xhtml" xmlns:v="urn:schemas-microsoft-com:vml" xmlns:o="urn:schemas-microsoft-com:office:office">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width">
  <meta http-equiv="X-UA-Compatible" content="IE=edge">
  <meta name="x-apple-disable-message-reformatting">
  <title>${title}</title>

  <style>
    /* Reset styles */
    body {
      margin: 0 !important;
      padding: 0 !important;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
      background-color: #f3f4f6;
      -webkit-text-size-adjust: 100%;
      -ms-text-size-adjust: 100%;
    }

    table {
      border-spacing: 0;
      border-collapse: collapse;
    }

    td {
      padding: 0;
    }

    img {
      border: 0;
      outline: none;
      text-decoration: none;
      -ms-interpolation-mode: bicubic;
    }

    a {
      color: #1e40af;
      text-decoration: none;
    }

    /* Main container */
    .email-container {
      max-width: 600px;
      margin: 0 auto;
    }

    /* Header */
    .header {
      background-color: #1e3a8a;
      padding: 32px 24px;
      text-align: center;
    }

    .logo {
      color: #ffffff;
      font-size: 28px;
      font-weight: bold;
      margin: 0;
    }

    /* Content */
    .content {
      background-color: #ffffff;
      padding: 40px 32px;
    }

    .content h1 {
      color: #111827;
      font-size: 24px;
      font-weight: 600;
      margin: 0 0 16px 0;
    }

    .content h2 {
      color: #374151;
      font-size: 20px;
      font-weight: 600;
      margin: 24px 0 12px 0;
    }

    .content p {
      color: #4b5563;
      font-size: 16px;
      line-height: 24px;
      margin: 0 0 16px 0;
    }

    /* Button */
    .button {
      display: inline-block;
      padding: 12px 32px;
      background-color: #1e40af;
      color: #ffffff !important;
      font-size: 16px;
      font-weight: 600;
      text-decoration: none;
      border-radius: 6px;
      margin: 16px 0;
    }

    .button:hover {
      background-color: #1e3a8a;
    }

    /* Alert box */
    .alert {
      background-color: #fef2f2;
      border-left: 4px solid #dc2626;
      padding: 16px;
      margin: 16px 0;
      border-radius: 4px;
    }

    .alert p {
      color: #991b1b;
      margin: 0;
    }

    /* Info box */
    .info {
      background-color: #eff6ff;
      border-left: 4px solid #2563eb;
      padding: 16px;
      margin: 16px 0;
      border-radius: 4px;
    }

    .info p {
      color: #1e40af;
      margin: 0;
    }

    /* Success box */
    .success {
      background-color: #f0fdf4;
      border-left: 4px solid #16a34a;
      padding: 16px;
      margin: 16px 0;
      border-radius: 4px;
    }

    .success p {
      color: #15803d;
      margin: 0;
    }

    /* Footer */
    .footer {
      background-color: #f9fafb;
      padding: 32px 24px;
      text-align: center;
    }

    .footer p {
      color: #6b7280;
      font-size: 14px;
      line-height: 20px;
      margin: 0 0 8px 0;
    }

    .footer a {
      color: #1e40af;
      text-decoration: underline;
    }

    /* Responsive */
    @media screen and (max-width: 600px) {
      .email-container {
        width: 100% !important;
      }

      .content {
        padding: 24px 20px !important;
      }

      .header {
        padding: 24px 20px !important;
      }

      .footer {
        padding: 24px 20px !important;
      }
    }
  </style>
</head>
<body style="margin: 0; padding: 0; background-color: #f3f4f6;">
  <!-- Preheader text (hidden but read by email clients) -->
  <div style="display: none; max-height: 0px; overflow: hidden;">
    ${preheader}
  </div>

  <!-- Main container -->
  <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%" style="background-color: #f3f4f6;">
    <tr>
      <td style="padding: 40px 20px;">
        <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="600" class="email-container" style="margin: 0 auto; max-width: 600px;">

          <!-- Header -->
          <tr>
            <td class="header" style="background-color: #1e3a8a; padding: 32px 24px; text-align: center;">
              <h1 class="logo" style="color: #ffffff; font-size: 28px; font-weight: bold; margin: 0;">
                🔐 LightKPR
              </h1>
              <p style="color: #93c5fd; font-size: 14px; margin: 8px 0 0 0;">
                Legacy Protection & Dead Man's Switch
              </p>
            </td>
          </tr>

          <!-- Content -->
          <tr>
            <td class="content" style="background-color: #ffffff; padding: 40px 32px;">
              ${content}
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td class="footer" style="background-color: #f9fafb; padding: 32px 24px; text-align: center;">
              <p style="color: #6b7280; font-size: 14px; margin: 0 0 8px 0;">
                This email was sent by <strong>LightKPR</strong>
              </p>
              <p style="color: #6b7280; font-size: 14px; margin: 0 0 16px 0;">
                <a href="https://lightkpr.com/privacy" style="color: #1e40af;">Privacy Policy</a> •
                <a href="https://lightkpr.com/terms" style="color: #1e40af;">Terms of Service</a>
              </p>
              <p style="color: #9ca3af; font-size: 12px; margin: 0;">
                © ${new Date().getFullYear()} LightKPR. All rights reserved.
              </p>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>
  `.trim();
}

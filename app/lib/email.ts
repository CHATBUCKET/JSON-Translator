import nodemailer from "nodemailer";

export interface SendEmailOptions {
  to: string;
  subject: string;
  text: string;
  html: string;
}

function getTransporter() {
  const host = process.env.SMTP_HOST;
  const port = Number(process.env.SMTP_PORT || 587);
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;

  if (!host || !user || !pass) {
    return null;
  }

  return nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    auth: { user, pass },
  });
}

export async function sendEmail({ to, subject, text, html }: SendEmailOptions): Promise<boolean> {
  const transporter = getTransporter();
  if (!transporter) {
    console.warn(`[email] SMTP not configured. Skipped email to ${to} (${subject}).`);
    return false;
  }

  const from = process.env.SMTP_FROM || process.env.SMTP_USER || "no-reply@jsontranslator.studio";

  try {
    await transporter.sendMail({ from, to, subject, text, html });
    return true;
  } catch (err) {
    console.error(`[email] Failed to send email to ${to} (${subject}):`, err);
    return false;
  }
}

export interface EmailTemplateOptions {
  badge: string;
  title: string;
  subtitle: string;
  bodyHtml: string;
  ctaLabel?: string;
  ctaUrl?: string;
  footerNote?: string;
}

export function renderEmailTemplate({
  badge,
  title,
  subtitle,
  bodyHtml,
  ctaLabel,
  ctaUrl,
  footerNote = "You received this email because of activity on your JSON Translator Studio account.",
}: EmailTemplateOptions): string {
  const ctaBlock =
    ctaLabel && ctaUrl
      ? `<div style="margin:28px 0 8px 0;">
           <a href="${ctaUrl}" style="display:inline-block;background-color:#10B981;color:#070B0A;font-weight:700;font-size:14px;text-decoration:none;padding:12px 24px;border-radius:8px;">
             ${ctaLabel}
           </a>
         </div>`
      : "";

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
</head>
<body style="margin:0;padding:0;background-color:#070B0A;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#F7FAF9;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#070B0A;padding:40px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;background-color:#0D1412;border:1px solid #1A2924;border-radius:14px;overflow:hidden;">
          <tr>
            <td style="padding:28px 32px 20px 32px;border-bottom:1px solid #1A2924;background-color:#121C19;">
              <div style="font-size:12px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;color:#10B981;margin-bottom:8px;">
                ${badge}
              </div>
              <div style="font-size:22px;font-weight:700;color:#FFFFFF;line-height:1.3;">
                ${title}
              </div>
              <div style="font-size:14px;color:#A7B8B2;margin-top:6px;line-height:1.5;">
                ${subtitle}
              </div>
            </td>
          </tr>
          <tr>
            <td style="padding:28px 32px;font-size:15px;line-height:1.65;color:#E5F2EC;">
              ${bodyHtml}
              ${ctaBlock}
            </td>
          </tr>
          <tr>
            <td style="padding:18px 32px;border-top:1px solid #1A2924;background-color:#070B0A;font-size:12px;color:#6E857D;line-height:1.5;">
              <div style="font-weight:600;color:#A7B8B2;margin-bottom:4px;">JSON Translator Studio</div>
              ${footerNote}
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

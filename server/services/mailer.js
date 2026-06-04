import nodemailer from 'nodemailer';

let transporter = null;

/** Trim and strip wrapping quotes from .env values */
function env(name) {
  const raw = process.env[name];
  if (raw == null || raw === '') return '';
  return String(raw).trim().replace(/^["']|["']$/g, '');
}

/** Gmail app passwords are 16 chars; spaces in .env or copy/paste are ignored */
function smtpPassword() {
  return env('SMTP_PASS').replace(/\s+/g, '');
}

export function isSmtpConfigured() {
  return Boolean(env('SMTP_HOST') && env('SMTP_USER') && smtpPassword() && env('SMTP_FROM'));
}

function getTransporter() {
  if (!isSmtpConfigured()) return null;
  if (!transporter) {
    const port = Number(env('SMTP_PORT')) || 587;
    const secure = env('SMTP_SECURE') === 'true' || port === 465;

    transporter = nodemailer.createTransport({
      host: env('SMTP_HOST'),
      port,
      secure,
      auth: {
        user: env('SMTP_USER'),
        pass: smtpPassword(),
      },
    });
  }
  return transporter;
}

/** Call on startup or from admin health check — surfaces auth / connection errors */
export async function verifySmtpConnection() {
  if (!isSmtpConfigured()) {
    return { ok: false, reason: 'missing_env', message: 'SMTP_HOST, SMTP_USER, SMTP_PASS, and SMTP_FROM are required' };
  }
  try {
    const transport = getTransporter();
    await transport.verify();
    return { ok: true, message: 'SMTP connection verified' };
  } catch (err) {
    console.error('[mailer] SMTP verify failed:', err.message);
    return { ok: false, reason: 'connection_failed', message: err.message };
  }
}

export async function sendPasswordResetEmail({ to, firstName, resetToken }) {
  const clientUrl = process.env.CLIENT_URL || 'http://localhost:5173';
  const resetUrl = `${clientUrl}/forgot-password?email=${encodeURIComponent(to)}&token=${resetToken}`;
  const appName = env('APP_NAME') || 'TWZ Ltd Fire Safety';

  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 520px; margin: 0 auto;">
      <h2 style="color: #e85d04;">${appName}</h2>
      <p>Hello ${firstName || 'there'},</p>
      <p>You requested a password reset. Use the code below within 15 minutes:</p>
      <p style="font-size: 28px; font-weight: bold; letter-spacing: 0.2em; color: #1a2332;">${resetToken}</p>
      <p>Or open this link to reset your password:</p>
      <p><a href="${resetUrl}">${resetUrl}</a></p>
      <p style="color: #666; font-size: 13px;">If you did not request this, you can ignore this email.</p>
    </div>
  `;

  const text = `Hello ${firstName || 'there'},\n\nYour password reset code is: ${resetToken}\n\nIt expires in 15 minutes.\n\nReset page: ${resetUrl}\n\nIf you did not request this, ignore this email.`;

  if (!isSmtpConfigured()) {
    console.warn('[mailer] SMTP not configured — password reset email not sent');
    console.log(`[mailer:dev] Reset code for ${to}: ${resetToken}`);
    return { sent: false, devMode: true };
  }

  const transport = getTransporter();
  try {
    await transport.verify();
    await transport.sendMail({
      from: env('SMTP_FROM'),
      to,
      subject: `${appName} — Password reset code`,
      text,
      html,
    });
    return { sent: true };
  } catch (err) {
    console.error('[mailer] Failed to send reset email:', err.message);
    throw new Error(
      `Email could not be sent (${err.message}). Check SMTP_USER, SMTP_PASS (Gmail App Password), and restart the server after editing .env.`
    );
  }
}

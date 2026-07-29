const nodemailer = require('nodemailer');

const isConfigured = Boolean(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS);

let transporter = null;
if (isConfigured) {
  transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT) || 587,
    secure: Number(process.env.SMTP_PORT) === 465,
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS }
  });
}

/**
 * Sends the "reset your password" email. If SMTP isn't configured
 * (no SMTP_HOST/SMTP_USER/SMTP_PASS in .env), this logs the reset link
 * to the console instead of failing outright - lets password reset work
 * end-to-end in local dev before you've set up a real mail provider
 * (SendGrid, Gmail SMTP, etc). Fill in those env vars for real delivery.
 */
async function sendPasswordResetEmail(toEmail, resetUrl) {
  if (!isConfigured) {
    console.log('\n[mailer] SMTP not configured - printing reset link instead of emailing it:');
    console.log(`[mailer] To: ${toEmail}`);
    console.log(`[mailer] Reset link: ${resetUrl}\n`);
    return { delivered: false };
  }

  await transporter.sendMail({
    from: process.env.SMTP_FROM || process.env.SMTP_USER,
    to: toEmail,
    subject: 'Reset your AssetTrack password',
    text: `Someone requested a password reset for your account.\n\nReset your password here (valid for 1 hour):\n${resetUrl}\n\nIf you didn't request this, you can ignore this email.`,
    html: `<p>Someone requested a password reset for your account.</p>
           <p><a href="${resetUrl}">Reset your password</a> (valid for 1 hour).</p>
           <p>If you didn't request this, you can ignore this email.</p>`
  });
  return { delivered: true };
}

module.exports = { sendPasswordResetEmail, isConfigured };

const RESEND_API_URL = 'https://api.resend.com/emails';

const isConfigured = Boolean(process.env.RESEND_API_KEY);

/**
 * Sends the "reset your password" email via Resend's HTTP API.
 * (Switched from SMTP/nodemailer because most free-tier hosts, including
 * Render's free web services, block outbound SMTP ports 25/465/587 -
 * an HTTPS call like this isn't affected by that.)
 *
 * If RESEND_API_KEY isn't set, this logs the reset link to the console
 * instead of failing outright - lets password reset work end-to-end in
 * local dev before you've wired up a real Resend account.
 *
 * NOTE: until you verify your own domain in Resend, their API will only
 * actually deliver to the email address you signed up with (their
 * sandbox restriction) - it doesn't matter what RESEND_FROM is set to.
 * See https://resend.com/domains to lift that restriction.
 */
async function sendPasswordResetEmail(toEmail, resetUrl) {
  if (!isConfigured) {
    console.log('\n[mailer] RESEND_API_KEY not configured - printing reset link instead of emailing it:');
    console.log(`[mailer] To: ${toEmail}`);
    console.log(`[mailer] Reset link: ${resetUrl}\n`);
    return { delivered: false };
  }

  const response = await fetch(RESEND_API_URL, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${process.env.RESEND_API_KEY}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      from: process.env.RESEND_FROM || 'onboarding@resend.dev',
      to: toEmail,
      subject: 'Reset your AssetTrack password',
      text: `Someone requested a password reset for your account.\n\nReset your password here (valid for 1 hour):\n${resetUrl}\n\nIf you didn't request this, you can ignore this email.`,
      html: `<p>Someone requested a password reset for your account.</p>
             <p><a href="${resetUrl}">Reset your password</a> (valid for 1 hour).</p>
             <p>If you didn't request this, you can ignore this email.</p>`
    })
  });

  if (!response.ok) {
    const errBody = await response.text().catch(() => '');
    throw new Error(`Resend API error (${response.status}): ${errBody}`);
  }

  return { delivered: true };
}

module.exports = { sendPasswordResetEmail, isConfigured };
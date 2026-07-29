const BREVO_API_URL = 'https://api.brevo.com/v3/smtp/email';

const isConfigured = Boolean(process.env.BREVO_API_KEY);

/**
 * Sends the "reset your password" email via Brevo's transactional email
 * HTTP API (not SMTP - Render's free tier blocks outbound SMTP ports
 * 25/465/587, so a plain HTTPS call sidesteps that entirely).
 *
 * Unlike some providers' sandbox modes, Brevo's free tier does NOT
 * restrict which recipients you can send to - once BREVO_SENDER_EMAIL is
 * verified as a sender in your Brevo account (Senders, Domains &
 * Dedicated IPs -> Senders), you can send to any real recipient, up to
 * the free plan's daily cap. No per-recipient key juggling needed.
 *
 * If BREVO_API_KEY isn't set, this logs the reset link to the console
 * instead of failing outright - lets password reset work end-to-end in
 * local dev before you've wired up a real Brevo account.
 */
async function sendPasswordResetEmail(toEmail, resetUrl) {
  if (!isConfigured) {
    console.log('\n[mailer] BREVO_API_KEY not configured - printing reset link instead of emailing it:');
    console.log(`[mailer] To: ${toEmail}`);
    console.log(`[mailer] Reset link: ${resetUrl}\n`);
    return { delivered: false };
  }

  const response = await fetch(BREVO_API_URL, {
    method: 'POST',
    headers: {
      'api-key': process.env.BREVO_API_KEY,
      'Content-Type': 'application/json',
      'Accept': 'application/json'
    },
    body: JSON.stringify({
      sender: {
        email: process.env.BREVO_SENDER_EMAIL,
        name: process.env.BREVO_SENDER_NAME || 'AssetTrack'
      },
      to: [{ email: toEmail }],
      subject: 'Reset your AssetTrack password',
      textContent: `Someone requested a password reset for your account.\n\nReset your password here (valid for 1 hour):\n${resetUrl}\n\nIf you didn't request this, you can ignore this email.`,
      htmlContent: `<p>Someone requested a password reset for your account.</p>
             <p><a href="${resetUrl}">Reset your password</a> (valid for 1 hour).</p>
             <p>If you didn't request this, you can ignore this email.</p>`
    })
  });

  if (!response.ok) {
    const errBody = await response.text().catch(() => '');
    throw new Error(`Brevo API error (${response.status}): ${errBody}`);
  }

  return { delivered: true };
}

module.exports = { sendPasswordResetEmail, isConfigured };
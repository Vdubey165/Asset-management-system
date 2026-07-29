const RESEND_API_URL = 'https://api.resend.com/emails';

/**
 * Resend's free/sandbox mode only delivers to the exact email address
 * that owns the API key - it will NOT deliver to any other recipient
 * until a domain is verified (which costs money you don't have to spend
 * right now). Workaround: each person who needs real reset emails signs
 * up their own free Resend account and we pick whichever API key matches
 * the recipient's address.
 *
 * RESEND_API_KEY_MAP is a JSON string in .env, e.g.:
 *   RESEND_API_KEY_MAP={"vdubey1653@gmail.com":"re_abc...","kunalkatyal30@gmail.com":"re_xyz..."}
 * RESEND_API_KEY stays as a fallback/default key (e.g. your own).
 */
function loadKeyMap() {
  if (!process.env.RESEND_API_KEY_MAP) return {};
  try {
    return JSON.parse(process.env.RESEND_API_KEY_MAP);
  } catch (err) {
    console.error('[mailer] RESEND_API_KEY_MAP is not valid JSON - ignoring it:', err.message);
    return {};
  }
}

function resolveApiKey(toEmail) {
  const keyMap = loadKeyMap();
  // Exact match first (case-insensitive), then fall back to the default key.
  const normalizedTo = toEmail.trim().toLowerCase();
  const matchedEntry = Object.entries(keyMap).find(
    ([email]) => email.trim().toLowerCase() === normalizedTo
  );
  return matchedEntry ? matchedEntry[1] : process.env.RESEND_API_KEY;
}

/**
 * Sends the "reset your password" email via Resend's HTTP API.
 * (Switched from SMTP/nodemailer because most free-tier hosts, including
 * Render's free web services, block outbound SMTP ports 25/465/587 -
 * an HTTPS call like this isn't affected by that.)
 *
 * If no matching API key is found for a recipient, this logs the reset
 * link to the console instead of failing outright.
 */
async function sendPasswordResetEmail(toEmail, resetUrl) {
  const apiKey = resolveApiKey(toEmail);

  if (!apiKey) {
    console.log('\n[mailer] No Resend API key configured for this recipient - printing reset link instead of emailing it:');
    console.log(`[mailer] To: ${toEmail}`);
    console.log(`[mailer] Reset link: ${resetUrl}\n`);
    return { delivered: false };
  }

  const response = await fetch(RESEND_API_URL, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${apiKey}`,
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

module.exports = { sendPasswordResetEmail };
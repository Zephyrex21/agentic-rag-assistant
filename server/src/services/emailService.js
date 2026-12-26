const BREVO_API_URL = 'https://api.brevo.com/v3/smtp/email';

function readEnv(name) {
  return (process.env[name] || '').trim();
}

function isConfigured() {
  return Boolean(readEnv('BREVO_API_KEY') && readEnv('BREVO_FROM'));
}

function otpEmailContent(code) {
  return {
    subject: `${code} is your Agentic Knowledge Engine sign-in code`,
    text: `Your sign-in code is ${code}\n\nIt expires in 10 minutes. If you didn't request this, you can safely ignore this email.`,
    html: `
      <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; max-width: 420px; margin: 0 auto; padding: 32px 24px; color: #1a1a1a;">
        <p style="font-size: 14px; color: #6b6b6b; margin: 0 0 8px;">Agentic Knowledge Engine</p>
        <h1 style="font-size: 20px; margin: 0 0 20px;">Your sign-in code</h1>
        <div style="font-size: 32px; font-weight: 700; letter-spacing: 6px; background: #f4f4f4; border-radius: 10px; padding: 16px 20px; text-align: center; margin-bottom: 20px;">${code}</div>
        <p style="font-size: 13px; color: #6b6b6b; line-height: 1.5;">
          This code expires in 10 minutes. If you didn't request this, you can safely ignore this email - no account changes were made.
        </p>
      </div>
    `,
  };
}

// Brevo is the only mail transport. No provider fallbacks or OTP logging.
async function sendOtpEmail(email, code) {
  if (!isConfigured()) throw new Error('Email delivery unavailable (Brevo not configured)');
  const { subject, html } = otpEmailContent(code);
  try {
    const response = await fetch(BREVO_API_URL, {
      method: 'POST',
      signal: AbortSignal.timeout(8000),
      headers: { 'api-key': readEnv('BREVO_API_KEY'), 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({
        sender: { name: 'Agentic Knowledge Engine', email: readEnv('BREVO_FROM') },
        to: [{ email }], subject, htmlContent: html,
      }),
    });
    if (!response.ok) throw new Error(`Brevo API responded ${response.status}`);
    const result = await response.json();
    if (typeof result?.messageId !== 'string' || !result.messageId) throw new Error('Brevo delivery not acknowledged');
    console.info('[email] OTP accepted by Brevo');
  } catch (err) {
    // Never log a provider response body, recipient, credential or OTP.
    const status = String(err?.message || '').match(/responded (\d{3})/)?.[1];
    const detail = status || (err?.name === 'TimeoutError' ? 'timeout' : 'delivery failed');
    console.warn('[email] Brevo ' + detail);
    throw new Error('Email delivery unavailable (Brevo ' + detail + ')');
  }
}

module.exports = { sendOtpEmail, isConfigured };

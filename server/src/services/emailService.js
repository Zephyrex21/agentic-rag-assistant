const nodemailer = require('nodemailer');
const { parseIntEnv } = require('../utils/envConfig');

const BREVO_API_URL = 'https://api.brevo.com/v3/smtp/email';
const RESEND_API_URL = 'https://api.resend.com/emails';
const SENDGRID_API_URL = 'https://api.sendgrid.com/v3/mail/send';

let smtpTransporter = null;
let loggedDevModeWarning = false;

// Trimmed - copy-pasting a value into a host's env var UI picking up a
// stray leading/trailing space or newline is a genuinely common way for
// "I definitely typed this right" credentials to still fail, and it fails
// SILENTLY (no clear "invalid character" error, just a rejected request) -
// trimming here removes an entire class of "it must be my key" debugging
// dead ends for free.
function readEnv(name) {
  const value = process.env[name];
  return typeof value === 'string' ? value.trim() : value;
}

// SendGrid needs BOTH a key and a from-address - unlike Resend, which has
// a working shared default sender (onboarding@resend.dev) for the
// no-domain case, SendGrid has no such fallback: sending requires a
// Verified Sender Identity, which for a no-domain setup means the exact
// address you ran Single Sender Verification for (see SENDGRID_FROM's
// comment in .env.example) - there's no generic address that would work.
function sendgridConfigured() {
  return Boolean(readEnv('SENDGRID_API_KEY') && readEnv('SENDGRID_FROM'));
}

function resendConfigured() {
  return Boolean(readEnv('RESEND_API_KEY'));
}

function smtpConfigured() {
  return Boolean(readEnv('SMTP_HOST') && readEnv('SMTP_USER') && readEnv('SMTP_PASS'));
}

function brevoConfigured() {
  return Boolean(readEnv('BREVO_API_KEY') && readEnv('BREVO_FROM'));
}
function selectedProvider() {
  return (readEnv('EMAIL_PROVIDER') || 'auto').toLowerCase();
}
function isConfigured() {
  const provider = selectedProvider();
  if (provider === 'brevo') return brevoConfigured();
  if (provider === 'sendgrid') return sendgridConfigured();
  if (provider === 'resend') return resendConfigured();
  if (provider === 'smtp') return smtpConfigured();
  return provider === 'auto' && (brevoConfigured() || sendgridConfigured() || resendConfigured() || smtpConfigured());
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

/**
 * SendGrid's "Single Sender Verification" is the one option here that
 * doesn't need a domain AND doesn't restrict who you can send TO (unlike
 * Resend's no-domain sandbox mode, which only delivers to the account's
 * own signup address - a hard product restriction, not a config option).
 * You verify ONE email address you already own (a personal Gmail address
 * is fine) as your sender identity in the SendGrid dashboard, and from
 * then on can send to any recipient. See SENDGRID_FROM's comment in
 * .env.example for the exact setup steps.
 */
async function sendViaSendgrid(email, code) {
  const { subject, text, html } = otpEmailContent(code);

  const res = await fetch(SENDGRID_API_URL, {
    method: 'POST',
    signal: AbortSignal.timeout(8000),
    headers: {
      Authorization: `Bearer ${readEnv('SENDGRID_API_KEY')}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      personalizations: [{ to: [{ email }] }],
      from: { email: readEnv('SENDGRID_FROM'), name: 'Agentic Knowledge Engine' },
      subject,
      content: [
        { type: 'text/plain', value: text },
        { type: 'text/html', value: html },
      ],
    }),
  });

  if (!res.ok) {
    const body = await res.text().catch(() => '');
    throw new Error(`SendGrid API responded ${res.status}: ${body || res.statusText}`);
  }
}

/**
 * Resend's API is a single HTTPS POST with a JSON body and an API-key
 * bearer header - no persistent connection, no protocol handshake, no
 * separate auth negotiation the way SMTP needs. Fast and reliable IF a
 * verified domain is configured - without one, Resend's shared
 * onboarding@resend.dev sender only delivers to the account's OWN signup
 * email (their anti-abuse sandbox restriction), which makes it unsuitable
 * for "any real user can sign in" without also owning a domain. See
 * sendViaSendgrid above for the no-domain alternative.
 */
async function sendViaResend(email, code) {
  const { subject, text, html } = otpEmailContent(code);
  const from = readEnv('RESEND_FROM') || 'Agentic Knowledge Engine <onboarding@resend.dev>';

  const res = await fetch(RESEND_API_URL, {
    method: 'POST',
    signal: AbortSignal.timeout(8000),
    headers: {
      Authorization: `Bearer ${readEnv('RESEND_API_KEY')}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ from, to: [email], subject, text, html }),
  });

  if (!res.ok) {
    const body = await res.text().catch(() => '');
    throw new Error(`Resend API responded ${res.status}: ${body || res.statusText}`);
  }
}

// HTTPS delivery works on free Render without SMTP ports or additional SDKs.
async function sendViaBrevo(email, code) {
  const { subject, html } = otpEmailContent(code);
  const response = await fetch(BREVO_API_URL, {
    method: 'POST',
    signal: AbortSignal.timeout(8000),
    headers: { 'api-key': readEnv('BREVO_API_KEY'), 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({ sender: { name: 'Agentic Knowledge Engine', email: readEnv('BREVO_FROM') }, to: [{ email }], subject, htmlContent: html }),
  });
  if (!response.ok) throw new Error(`Brevo API responded ${response.status}`);
  const result = await response.json();
  if (typeof result?.messageId !== 'string' || !result.messageId) throw new Error('Brevo delivery not acknowledged');
}

function getSmtpTransporter() {
  if (!smtpTransporter) {
    smtpTransporter = nodemailer.createTransport({
      host: readEnv('SMTP_HOST'),
      port: parseIntEnv('SMTP_PORT', 587),
      // true for port 465 (implicit TLS), false for 587/others (STARTTLS,
      // which nodemailer negotiates automatically) - see .env.example.
      secure: readEnv('SMTP_SECURE') === 'true',
      connectionTimeout: 8000,
      greetingTimeout: 8000,
      socketTimeout: 10000,
      auth: { user: readEnv('SMTP_USER'), pass: readEnv('SMTP_PASS') },
    });
  }
  return smtpTransporter;
}

async function sendViaSmtp(email, code) {
  const { subject, text, html } = otpEmailContent(code);
  const from = readEnv('SMTP_FROM') || readEnv('SMTP_USER');
  await getSmtpTransporter().sendMail({ from, to: email, subject, text, html });
}

/** Try each configured provider in order; never log OTPs in production. */
async function sendOtpEmail(email, code) {
  const providers = [
    ['Brevo', brevoConfigured, sendViaBrevo],
    ['SendGrid', sendgridConfigured, sendViaSendgrid],
    ['Resend', resendConfigured, sendViaResend],
    ['SMTP', smtpConfigured, sendViaSmtp],
  ];
  const failures = [];
  const selected = selectedProvider();
  if (!['auto', 'brevo', 'sendgrid', 'resend', 'smtp'].includes(selected)) throw new Error('Email delivery unavailable (invalid EMAIL_PROVIDER)');
  if (selected !== 'auto' && !isConfigured()) throw new Error('Email delivery unavailable (selected provider not configured)');
  for (const [name, configured, send] of providers) {
    if ((selected !== 'auto' && selected !== name.toLowerCase()) || !configured()) continue;
    try {
      await send(email, code);
      console.info('[email] OTP accepted by ' + name);
      return;
    } catch (err) {
      // Never log a provider response body, recipient, or OTP; responses
      // can echo sensitive data. Record only the provider and status.
      const status = String(err?.message || '').match(/responded (\d{3})/)?.[1];
      const safeCode = String(err?.code || '').match(/^[A-Z0-9_]+$/)?.[0];
      const detail = [name, status || safeCode || 'delivery failed'].join(' ');
      failures.push(detail);
      console.warn('[email] ' + detail + '; trying next configured provider');
    }
  }
  if (failures.length || process.env.NODE_ENV === 'production') {
    throw new Error('Email delivery unavailable (' + (failures.join(', ') || 'no configured provider') + ')');
  }
  if (!loggedDevModeWarning) {
    console.warn('[email] No provider configured; local development only.');
    loggedDevModeWarning = true;
  }
  console.log(`[email] (dev mode, not actually sent) OTP code for ${email}: ${code}`);
}

module.exports = { sendOtpEmail, isConfigured, sendgridConfigured, resendConfigured, smtpConfigured, brevoConfigured };


const BREVO_API_URL = 'https://api.brevo.com/v3/smtp/email';

function readEnv(name) {
  return (process.env[name] || '').trim();
}

function isConfigured() {
  return Boolean(readEnv('BREVO_API_KEY') && readEnv('BREVO_FROM'));
}

function otpEmailContent(code) {
  // Keep the code out of notification subjects; the message body is the only
  // place it needs to appear. Escape even though the auth route generates digits.
  const safeCode = String(code).replace(/[&<>"']/g, ch => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[ch]);
  return {
    subject: 'Your Agentic Knowledge Engine verification code',
    html: `
<!doctype html>
<html lang="en">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Verify your sign-in</title></head>
<body style="margin:0;padding:0;background-color:#eef2f5;font-family:Arial,Helvetica,sans-serif;color:#152237;">
  <div style="display:none;max-height:0;max-width:0;overflow:hidden;opacity:0;font-size:1px;line-height:1px;mso-hide:all;">Complete your secure sign-in. This one-time verification code expires in 10 minutes.</div>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="#eef2f5" style="background-color:#eef2f5;">
    <tr><td align="center" style="padding:30px 12px;">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="#ffffff" style="max-width:560px;background-color:#ffffff;border:1px solid #dce4e9;border-radius:18px;overflow:hidden;">
        <tr><td bgcolor="#132434" style="padding:27px 28px;background-color:#132434;background-image:linear-gradient(125deg,#132434,#173d43);border-radius:17px 17px 0 0;">
          <table role="presentation" cellpadding="0" cellspacing="0" border="0">
            <tr>
              <td bgcolor="#76e7cc" align="center" valign="middle" width="44" height="44" style="width:44px;height:44px;background-color:#76e7cc;border-radius:12px;font-size:16px;font-weight:bold;letter-spacing:-1px;color:#153b39;">AK</td>
              <td valign="middle" style="padding-left:13px;color:#ffffff;">
                <p style="margin:0;font-size:17px;line-height:22px;font-weight:bold;color:#ffffff;">Agentic Knowledge Engine</p>
                <p style="margin:4px 0 0;font-size:12px;line-height:17px;color:#b8e3da;">Document intelligence &amp; verified answers</p>
              </td>
            </tr>
          </table>
        </td></tr>
        <tr><td bgcolor="#ffffff" style="padding:34px 28px 28px;background-color:#ffffff;">
          <p style="margin:0 0 10px;font-size:12px;line-height:17px;letter-spacing:1.3px;font-weight:bold;color:#087c68;">ACCOUNT VERIFICATION</p>
          <h1 style="margin:0 0 13px;font-size:27px;line-height:34px;letter-spacing:-0.6px;color:#152237;">Verify your sign-in</h1>
          <p style="margin:0 0 24px;font-size:15px;line-height:24px;color:#465568;">Use the one-time code below to continue to your knowledge workspace.</p>
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="#edf9f5" style="background-color:#edf9f5;border:1px solid #b9e4d8;border-radius:13px;">
            <tr><td align="center" style="padding:21px 8px 20px;">
              <p style="margin:0 0 12px;font-size:11px;line-height:16px;font-weight:bold;letter-spacing:1.7px;color:#206d60;">YOUR ONE-TIME CODE</p>
              <p style="margin:0;font-family:'Courier New',Courier,monospace;font-size:34px;line-height:43px;font-weight:bold;letter-spacing:6px;color:#123e36;">${safeCode}</p>
              <p style="margin:12px 0 0;font-size:13px;line-height:19px;color:#35675e;">Valid for 10 minutes &middot; Single use</p>
            </td></tr>
          </table>
          <p style="margin:21px 0 23px;font-size:14px;line-height:23px;color:#465568;">Return to the sign-in screen and enter this code. Never share or forward it, even with someone claiming to represent the project.</p>
          <table role="presentation" cellpadding="0" cellspacing="0" border="0">
            <tr><td bgcolor="#087c68" style="background-color:#087c68;border-radius:9px;"><a href="https://agentic-rag-assistant-seven.vercel.app/" style="display:inline-block;padding:13px 22px;border-radius:9px;color:#ffffff;font-size:14px;line-height:20px;font-weight:bold;text-decoration:none;">Open Agentic Knowledge Engine &rarr;</a></td></tr>
          </table>
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="#f5f7fa" style="margin-top:26px;background-color:#f5f7fa;border-radius:10px;">
            <tr><td style="padding:16px 17px;font-size:13px;line-height:21px;color:#465568;"><strong style="color:#152237;">Didn't request this code?</strong><br>You can safely ignore this message. No sign-in will be completed without successful verification.</td></tr>
          </table>
        </td></tr>
        <tr><td bgcolor="#f7f9fb" style="padding:23px 28px;background-color:#f7f9fb;border-top:1px solid #e3e9ed;border-radius:0 0 17px 17px;">
          <p style="margin:0 0 6px;font-size:14px;line-height:20px;font-weight:bold;color:#152237;">Built by Zephyrex</p>
          <p style="margin:0 0 11px;font-size:13px;line-height:21px;color:#465568;"><a href="https://github.com/Zephyrex21" style="color:#096e60;font-weight:bold;text-decoration:underline;">@Zephyrex21</a> &nbsp;&middot;&nbsp; <a href="https://github.com/Zephyrex21/agentic-rag-assistant" style="color:#096e60;text-decoration:underline;">Open-source repository</a></p>
          <p style="margin:0;font-size:12px;line-height:19px;color:#5c6c7b;">This automated security email was sent because a verification code was requested for your email address.</p>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`,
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

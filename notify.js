// Email notifications through Resend (https://resend.com).
// Disabled unless RESEND_API_KEY is set. A failed email never blocks a
// submission: the record is already saved and visible in the admin portal.

const esc = value => String(value ?? '').replace(/[&<>"']/g, char => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
}[char]));

export function notifyEnabled() {
  return Boolean(process.env.RESEND_API_KEY);
}

/**
 * @param {object} message
 * @param {string} message.subject
 * @param {Array<[string, unknown]>} message.rows  label/value pairs; empty values are skipped
 * @param {string} [message.path]  admin path to link to, e.g. '/admin/leads'
 * @param {string} [message.replyTo]  customer email, so staff can reply directly
 * @param {string} [fallbackTo]  used when RIVANO_NOTIFY_EMAIL is not set (e.g. the public contact email)
 */
export async function notifyStaff({ subject, rows, path = '/admin/dashboard', replyTo }, fallbackTo) {
  const key = process.env.RESEND_API_KEY;
  const to = (process.env.RIVANO_NOTIFY_EMAIL || fallbackTo || process.env.RIVANO_ADMIN_EMAIL || '').split(',').map(item => item.trim()).filter(Boolean);
  if (!key || !to.length) return false;
  const from = process.env.RIVANO_MAIL_FROM || 'Rivano Realty <onboarding@resend.dev>';
  const origin = /^https:\/\/[a-z0-9.-]+$/i.test(process.env.RIVANO_PUBLIC_URL || '') ? process.env.RIVANO_PUBLIC_URL : '';
  const shown = rows.filter(([, value]) => value !== undefined && value !== null && String(value).trim() !== '');
  const html = `<div style="font-family:Arial,sans-serif;color:#202421;max-width:560px">
<h2 style="font-family:Georgia,serif;font-weight:normal;color:#183D32;margin:0 0 16px">${esc(subject)}</h2>
<table style="border-collapse:collapse;width:100%">${shown.map(([label, value]) =>
    `<tr><td style="padding:8px 12px 8px 0;color:#5f675f;vertical-align:top;white-space:nowrap">${esc(label)}</td><td style="padding:8px 0;white-space:pre-line">${esc(value)}</td></tr>`).join('')}</table>
${origin ? `<p style="margin-top:24px"><a href="${esc(origin + path)}" style="background:#183D32;color:#F8F6F0;padding:10px 18px;text-decoration:none;border-radius:6px">Open in admin portal</a></p>` : ''}
<p style="margin-top:24px;font-size:12px;color:#5f675f">Sent automatically by rivanorealty.in</p></div>`;
  const text = [subject, '', ...shown.map(([label, value]) => `${label}: ${value}`), origin ? '\n' + origin + path : ''].join('\n');
  return sendEmail(key, { from, to, subject: '[Rivano] ' + subject, html, text,
    ...(replyTo && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(replyTo) ? { reply_to: replyTo } : {}) });
}

export async function notifyVendorApproval(email, name) {
  const key = process.env.RESEND_API_KEY;
  const from = process.env.RIVANO_MAIL_FROM;
  if (!key || !from || !/^[^\s@,()]+@[^\s@,()]+\.[^\s@,()]+$/.test(email)) return false;
  const origin = /^https:\/\/[a-z0-9.-]+$/i.test(process.env.RIVANO_PUBLIC_URL || '') ? process.env.RIVANO_PUBLIC_URL : 'https://rivanorealty.in';
  const login = origin + '/partner/login';
  const greeting = name ? 'Hi ' + name + ',' : 'Hello,';
  const subject = 'Your Rivano vendor account is approved';
  const message = 'Sign in with the email and password you chose when you registered. You can manage your properties from My Properties.';
  return sendEmail(key, { from, to: [email], subject,
    text: [greeting, subject + '.', message, 'Partner Login: ' + login, 'Rivano Realty'].join('\n\n'),
    html: `<p>${esc(greeting)}</p><p>${subject}.</p><p>${message}</p><p><a href="${esc(login)}">Partner Login</a></p><p>Rivano Realty</p>` });
}

async function sendEmail(key, message) {
  try {
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST', signal: AbortSignal.timeout(6000), redirect: 'error',
      headers: { Authorization: 'Bearer ' + key, 'Content-Type': 'application/json' },
      body: JSON.stringify(message),
    });
    if (!response.ok) {
      console.error('Notification email failed: HTTP ' + response.status);
      return false;
    }
    return true;
  } catch (error) {
    console.error('Notification email failed:', error.name || error.message);
    return false;
  }
}

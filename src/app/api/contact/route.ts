import { createHmac } from 'node:crypto';
import { isIP } from 'node:net';
import { createClient } from '@supabase/supabase-js';
import { Resend } from 'resend';

const maxBodyBytes = 48 * 1024;

async function readForm(request: Request) {
  const reader = request.body?.getReader();
  if (!reader) return null;
  const chunks: Uint8Array[] = [];
  let size = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > maxBodyBytes) {
        await reader.cancel();
        return null;
      }
      chunks.push(value);
    }
    return JSON.parse(Buffer.concat(chunks).toString('utf8'));
  } catch {
    return null;
  } finally {
    reader.releaseLock();
  }
}

export async function POST(request: Request) {
  if (request.headers.get('content-type')?.split(';')[0] !== 'application/json') {
    return Response.json({ error: 'JSON required.' }, { status: 415 });
  }
  const form = await readForm(request);
  if (!form || typeof form !== 'object' || Array.isArray(form)) {
    return Response.json({ error: 'Invalid submission.' }, { status: 400 });
  }
  if (form.website) return Response.json({ received: true });
  const fields = ['name', 'email', 'subject', 'message'] as const;
  if (fields.some(field => typeof form[field] !== 'string')) {
    return Response.json({ error: 'Required fields are missing.' }, { status: 400 });
  }
  const [name, email, subject, message] = fields.map(field => form[field].trim() as string);
  if (name.length < 2 || name.length > 120 || email.length > 254 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !subject || subject.length > 200 ||
      /[\r\n]/.test(name + subject) || message.length < 10 || message.length > 8000) {
    return Response.json({ error: 'Check the contact fields and their lengths.' }, { status: 400 });
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim().replace(/\/$/, '');
  const secret = process.env.SUPABASE_SERVICE_ROLE_KEY;
  let accepted: boolean;
  if (secret && url) {
    const ip = process.env.VERCEL === '1' ? request.headers.get('x-vercel-forwarded-for')?.trim() : '';
    const sender = ip && isIP(ip) ? `ip:${ip}` : `email:${email.toLowerCase()}`;
    const key = createHmac('sha256', secret).update(sender).digest('hex');
    const db = createClient(url, secret, { auth: { persistSession: false, autoRefreshToken: false } });
    const { data, error } = await db.rpc('submit_portfolio_contact', {
      p_sender_key: key, p_name: name, p_email: email, p_subject: subject, p_message: message,
    }).abortSignal(AbortSignal.timeout(8000));
    if (error || typeof data !== 'boolean') {
      return Response.json({ error: 'Inbox unavailable.' }, { status: 503 });
    }
    accepted = data;
  } else if (url === 'https://api.dri4n.com') {
    // The Bun backend validates and atomically limits this route before saving a message.
    const saved = await fetch(`${url}/rest/v1/messages`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify([{ name, email, subject, message }]),
      redirect: 'error',
      signal: AbortSignal.timeout(8000),
    }).catch(() => null);
    if (saved?.status !== 201 && saved?.status !== 429) {
      return Response.json({ error: 'Inbox unavailable.' }, { status: 503 });
    }
    accepted = saved.status === 201;
  } else {
    return Response.json({ error: 'Inbox unavailable.' }, { status: 503 });
  }
  if (!accepted) return Response.json({ error: 'Submission limit reached.' }, { status: 429 });

  const { RESEND_API_KEY, CONTACT_EMAIL_FROM, CONTACT_EMAIL_TO } = process.env;
  if (RESEND_API_KEY && CONTACT_EMAIL_FROM && CONTACT_EMAIL_TO) {
    try {
      const result = await new Resend(RESEND_API_KEY).emails.send({
        from: CONTACT_EMAIL_FROM, to: CONTACT_EMAIL_TO, replyTo: email,
        subject: `Portfolio contact: ${subject}`, text: `From: ${name} <${email}>\n\n${message}`,
      });
      if (result.error) console.error('Contact notification was declined.');
    } catch {
      console.error('Contact notification unavailable. Message saved in inbox.');
    }
  }
  return Response.json({ received: true }, { status: 201 });
}

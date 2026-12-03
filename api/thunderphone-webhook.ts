// Receives Thunder Phone "web.complete" events, saves a lead and emails an alert.
import { createHmac, timingSafeEqual } from 'node:crypto';
import { type Req, type Res, db, esc, sendMail, SERVICE_KEY, RESEND_KEY, SITE } from './_lib.js';

export const config = { api: { bodyParser: false } };

const SECRET = process.env.THUNDERPHONE_WEBHOOK_SECRET || '';
const NOTIFY = process.env.LEADS_NOTIFY_EMAIL || 'empiredigitalsworldwide@gmail.com';

async function raw(req: any): Promise<Buffer> {
  const chunks: Buffer[] = [];
  for await (const c of req) chunks.push(Buffer.isBuffer(c) ? c : Buffer.from(c));
  return Buffer.concat(chunks);
}

function verify(header: string, method: string, path: string, body: Buffer): boolean {
  if (!SECRET || !header) return false;
  let t = 0;
  const sigs: string[] = [];
  for (const part of header.split(',')) {
    const [k, v = ''] = part.trim().split('=', 2);
    if (k === 't' && /^\d+$/.test(v)) t = Number(v);
    else if (k === 'v1') sigs.push(v);
  }
  if (!t || Math.abs(Date.now() / 1000 - t) > 300) return false;
  const expected = Buffer.from(createHmac('sha256', SECRET).update(`${t}\n${method.toUpperCase()}\n${path}\n`).update(body).digest('hex'));
  return sigs.some((s) => {
    const b = Buffer.from(s);
    return b.length === expected.length && timingSafeEqual(b, expected);
  });
}

const clean = (v: unknown, n = 200) => (typeof v === 'string' && v.trim() ? v.trim().slice(0, n) : null);

export default async function handler(req: Req, res: Res) {
  if (req.method !== 'POST') return res.status(405).json({ ok: false });
  if (!SERVICE_KEY || !SECRET) return res.status(500).json({ ok: false, message: 'Not configured' });

  const body = await raw(req);
  const sigHeader = String(req.headers['x-thunderphone-signature-v2'] || '');
  const url = String((req as any).url || '/api/thunderphone-webhook');
  if (!verify(sigHeader, 'POST', url, body)) return res.status(401).json({ ok: false });

  let event: any;
  try {
    event = JSON.parse(body.toString('utf8'));
  } catch {
    return res.status(400).json({ ok: false });
  }
  if (event?.type !== 'web.complete') return res.status(200).json({ ok: true, ignored: true });

  const d = event.data || {};
  const turns: any[] = d.transcripts || d.history || [];
  const callerTurns = turns.filter((t) => t.role === 'user' && typeof t.content === 'string').length;
  const f = d.extracted_data?.fields || {};
  const name = clean(f.customer_name);
  const business = clean(f.business_name);
  const whatsapp = clean(f.whatsapp_number, 30);
  const pkg = clean(f.package_interest, 60);
  const need = clean(f.project_need, 400);
  const email = clean(f.customer_email, 120);
  const hasContact = !!(name || whatsapp || email);

  // Skip silent calls and tests where nobody really spoke.
  if (!hasContact && callerTurns < 2) return res.status(200).json({ ok: true, skipped: true });

  const transcript = turns
    .filter((t) => (t.role === 'user' || t.role === 'agent' || t.role === 'model') && typeof t.content === 'string')
    .map((t) => ({ role: t.role === 'user' ? 'caller' : 'agent', text: String(t.content).slice(0, 600) }))
    .slice(0, 80);

  const ins = await db('leads?on_conflict=call_id', {
    method: 'POST',
    headers: { Prefer: 'resolution=ignore-duplicates,return=representation' },
    body: JSON.stringify({
      call_id: d.call_id ?? null,
      name,
      business,
      package_interest: pkg,
      whatsapp,
      email,
      need,
      summary: clean(d.summary, 1500),
      transcript,
      duration_seconds: d.duration_seconds ?? null,
      has_contact: hasContact,
    }),
  });
  if (!ins.ok) return res.status(500).json({ ok: false });
  const created = (await ins.json()) as unknown[];

  // A retry of the same event returns nothing: do not alert twice.
  if (created.length && RESEND_KEY) {
    const line = (k: string, v: string | null) => (v ? `<p style="margin:4px 0"><b>${k}:</b> ${esc(v)}</p>` : '');
    const wa = whatsapp ? `https://wa.me/${whatsapp.replace(/\D/g, '').replace(/^0/, '234')}` : '';
    const html = `<div style="font-family:Arial,sans-serif;line-height:1.5">
      <h2 style="margin:0 0 12px">${hasContact ? 'New lead from your AI voice agent' : 'New conversation on your AI voice agent'}</h2>
      ${line('Name', name)}${line('Business', business)}${line('Package', pkg)}${line('WhatsApp', whatsapp)}${line('Email', email)}${line('Needs', need)}${line('Call length', d.duration_seconds ? `${d.duration_seconds}s` : null)}
      ${d.summary ? `<p style="margin-top:12px">${esc(String(d.summary).slice(0, 1500))}</p>` : ''}
      ${wa ? `<p><a href="${wa}" style="background:#25d366;color:#000;padding:10px 20px;text-decoration:none;border-radius:5px;display:inline-block">Message on WhatsApp</a></p>` : ''}
      <p><a href="${SITE}/greatness">Open your admin to see the full transcript</a></p></div>`;
    await sendMail(NOTIFY, hasContact ? `New lead: ${name || whatsapp || email}` : 'New AI agent conversation', html);
  }
  return res.status(200).json({ ok: true });
}

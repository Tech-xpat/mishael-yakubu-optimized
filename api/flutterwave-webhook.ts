// Flutterwave payment notifications: records the order and emails you. Set the same secret hash in Flutterwave.
import { type Req, type Res, db, esc, sendMail, SERVICE_KEY, RESEND_KEY, SITE } from './_lib.js';

const HASH = process.env.FLW_WEBHOOK_HASH || '';
const FLW = process.env.FLW_SECRET_KEY || '';
const NOTIFY = process.env.LEADS_NOTIFY_EMAIL || 'empiredigitalsworldwide@gmail.com';

export default async function handler(req: Req, res: Res) {
  if (req.method !== 'POST') return res.status(405).json({ ok: false });
  if (!HASH || !FLW || !SERVICE_KEY) return res.status(503).json({ ok: false });
  if (String(req.headers['verif-hash'] || '') !== HASH) return res.status(401).json({ ok: false });

  const ev = req.body || {};
  const id = String(ev?.data?.id || '').replace(/\D/g, '');
  if (!/charge\.completed/i.test(String(ev?.event || ev?.type || '')) || !id) return res.status(200).json({ ok: true, ignored: true });

  // Confirm with Flutterwave before recording anything.
  const r = await fetch(`https://api.flutterwave.com/v3/transactions/${id}/verify`, { headers: { Authorization: `Bearer ${FLW}` } });
  const j = (await r.json().catch(() => ({}))) as any;
  const d = j?.data;
  if (!r.ok || d?.status !== 'successful' || d?.currency !== 'NGN') return res.status(200).json({ ok: true, unverified: true });

  const ins = await db('orders?on_conflict=tx_ref', {
    method: 'POST',
    headers: { Prefer: 'resolution=ignore-duplicates,return=representation' },
    body: JSON.stringify({
      tx_ref: d.tx_ref,
      flw_id: d.id,
      package: d.meta?.package_label || null,
      amount: d.amount,
      currency: d.currency,
      customer_name: d.customer?.name || null,
      customer_email: d.customer?.email || null,
    }),
  });
  if (!ins.ok) return res.status(500).json({ ok: false });
  const created = (await ins.json()) as unknown[];
  if (created.length && RESEND_KEY) {
    await sendMail(
      NOTIFY,
      `Payment received: ${d.meta?.package_label || 'package'} ₦${Number(d.amount).toLocaleString()}`,
      `<div style="font-family:Arial,sans-serif;line-height:1.5"><h2>Payment received</h2>
       <p><b>Package:</b> ${esc(String(d.meta?.package_label || ''))}</p><p><b>Amount:</b> ₦${Number(d.amount).toLocaleString()}</p>
       <p><b>Customer:</b> ${esc(String(d.customer?.name || ''))} (${esc(String(d.customer?.email || ''))})</p><p><b>Reference:</b> ${esc(String(d.tx_ref))}</p>
       <p>They will message you on WhatsApp. <a href="${SITE}/greatness">Open your admin</a></p></div>`,
    );
  }
  return res.status(200).json({ ok: true });
}

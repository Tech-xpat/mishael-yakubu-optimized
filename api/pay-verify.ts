// Confirms a Flutterwave payment for the success page. Reads from Flutterwave, never trusts the redirect alone.
import { type Req, type Res } from './_lib.js';

const FLW = process.env.FLW_SECRET_KEY || '';

export default async function handler(req: Req, res: Res) {
  const id = String(req.query?.transaction_id || '').replace(/\D/g, '');
  if (!FLW || !id) return res.status(400).json({ ok: false });
  const r = await fetch(`https://api.flutterwave.com/v3/transactions/${id}/verify`, { headers: { Authorization: `Bearer ${FLW}` } });
  const j = (await r.json().catch(() => ({}))) as any;
  const d = j?.data;
  const ok = r.ok && j?.status === 'success' && d?.status === 'successful' && d?.currency === 'NGN';
  res.status(200).json({ ok, package: d?.meta?.package_label || '', amount: d?.amount || 0, name: d?.customer?.name || '', ref: d?.tx_ref || '' });
}

// Starts a Flutterwave checkout for a fixed-price package. The amount always comes from the server-side price list.
import { type Req, type Res, SITE, validEmail } from './_lib.js';
import { LABELS, fixedAmount, loadPrices } from './_prices.js';

const FLW = process.env.FLW_SECRET_KEY || '';
const PAYABLE = ['starter', 'mini', 'growth'];

export default async function handler(req: Req, res: Res) {
  if (req.method === 'GET') return res.status(200).json({ enabled: !!FLW });
  if (req.method !== 'POST') return res.status(405).json({ ok: false, message: 'Method not allowed' });
  if (!FLW) return res.status(503).json({ ok: false, message: 'Online payment is not switched on yet. Please message Mishael on WhatsApp.' });

  const key = String(req.body?.package || '');
  const name = String(req.body?.name || '').trim().slice(0, 80);
  const email = String(req.body?.email || '').trim().toLowerCase();
  if (!PAYABLE.includes(key)) return res.status(400).json({ ok: false, message: 'This package is quoted on WhatsApp.' });
  if (!name || !validEmail(email)) return res.status(400).json({ ok: false, message: 'Enter your name and a valid email.' });

  const prices = await loadPrices();
  const amount = fixedAmount(prices[key]);
  if (!amount) return res.status(400).json({ ok: false, message: 'This package is quoted on WhatsApp.' });
  const label = LABELS.find(([k]) => k === key)?.[1] || key;

  const r = await fetch('https://api.flutterwave.com/v3/payments', {
    method: 'POST',
    headers: { Authorization: `Bearer ${FLW}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      tx_ref: `ED-${key}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      amount,
      currency: 'NGN',
      redirect_url: `${SITE}/pay/success`,
      customer: { email, name },
      meta: { package: key, package_label: label },
      customizations: { title: 'Empire Digitals Worldwide', description: label },
    }),
  });
  const j = (await r.json().catch(() => ({}))) as { status?: string; data?: { link?: string } };
  if (!r.ok || j.status !== 'success' || !j.data?.link) return res.status(502).json({ ok: false, message: 'Could not start the payment. Please try again or use WhatsApp.' });
  return res.status(200).json({ ok: true, link: j.data.link });
}

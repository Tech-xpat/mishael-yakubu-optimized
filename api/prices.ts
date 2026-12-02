// Public, read-only price list. The voice agent calls this so it always quotes the prices set in the admin.
import { type Req, type Res, SUPABASE_URL } from './_lib.js';

// Keep in step with DEFAULT_PRICES in app/src/lib/prices.ts (used until the admin saves prices).
const LABELS: [string, string][] = [
  ['starter', 'Starter Package'], ['mini', 'Mini Package'], ['growth', 'Growth Package'], ['mega', 'Mega Package'], ['super', 'Super Package'],
  ['ssd', 'SSD Optimization'], ['smm', 'Social Media Management'], ['idcards', 'ID Cards (up to 8)'], ['daily', '7 Social Media Posts/Flyers'],
  ['custom', 'Custom Designs'], ['bizcards', 'Business Cards'], ['banners', 'Physical Banners'],
];
const DEFAULTS: Record<string, string> = {
  starter: '₦30,000', mini: '₦130,000', growth: '₦350,000', mega: '₦700,000', super: 'From ₦2,500,000',
  ssd: '₦25,000', smm: '₦80,000 / month', idcards: '₦20,000', daily: '₦15,000', custom: 'From ₦10,000 per design', bizcards: '₦15,000', banners: '₦15,000 each',
};

export default async function handler(_req: Req, res: Res) {
  let src = DEFAULTS;
  try {
    const r = await fetch(`${SUPABASE_URL}/storage/v1/object/public/portfolio/_config/prices.json?v=${Date.now()}`);
    if (r.ok) src = (await r.json()) as Record<string, string>;
  } catch {
    /* use defaults */
  }
  const prices: Record<string, string> = {};
  for (const [k, label] of LABELS) if (typeof src[k] === 'string' && src[k].trim()) prices[label] = src[k].trim().slice(0, 60);
  res.setHeader('Cache-Control', 'public, max-age=0, s-maxage=30');
  res.status(200).json({
    prices,
    note: 'Quote these exactly as written. Anything not listed is quoted per project by Mishael on WhatsApp.',
  });
}

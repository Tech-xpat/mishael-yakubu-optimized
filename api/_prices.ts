// Server-side price list shared by /api/prices and /api/pay. Keep defaults in step with app/src/lib/prices.ts.
import { SUPABASE_URL } from './_lib.js';

export const LABELS: [string, string][] = [
  ['starter', 'Starter Package'], ['mini', 'Mini Package'], ['growth', 'Growth Package'], ['mega', 'Mega Package'], ['super', 'Super Package'],
  ['website', 'Website (on its own)'], ['ssd', 'SSD Optimization'], ['smm', 'Social Media Management'], ['idcards', 'ID Cards (up to 8)'],
  ['daily', '7 Social Media Posts/Flyers'], ['custom', 'Custom Designs'], ['bizcards', 'Business Cards'], ['banners', 'Physical Banners'],
];
export const DEFAULTS: Record<string, string> = {
  starter: '₦30,000', mini: '₦130,000', growth: '₦350,000', mega: '₦700,000', super: 'From ₦2,500,000',
  website: 'From ₦150,000, depends on the website', ssd: '₦25,000', smm: '₦80,000 / month', idcards: '₦20,000', daily: '₦15,000',
  custom: 'From ₦10,000 per design', bizcards: '₦15,000', banners: '₦15,000 each',
};

export async function loadPrices(): Promise<Record<string, string>> {
  try {
    const r = await fetch(`${SUPABASE_URL}/storage/v1/object/public/portfolio/_config/prices.json?v=${Date.now()}`);
    if (r.ok) return (await r.json()) as Record<string, string>;
  } catch {
    /* fall back */
  }
  return DEFAULTS;
}

/** A fixed naira amount, or null for "From ..." / text prices (those are quoted, not paid online). */
export function fixedAmount(price: string | undefined): number | null {
  const m = /^\s*₦?\s*([\d,]+)\s*$/.exec(price || '');
  if (!m) return null;
  const n = Number(m[1].replace(/,/g, ''));
  return Number.isFinite(n) && n >= 1000 ? n : null;
}

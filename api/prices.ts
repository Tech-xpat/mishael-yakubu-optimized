// Public, read-only price list. The voice agent calls this so it always quotes the prices set in the admin.
import { type Req, type Res } from './_lib.js';
import { LABELS, loadPrices } from './_prices.js';

export default async function handler(_req: Req, res: Res) {
  const src = await loadPrices();
  const prices: Record<string, string> = {};
  for (const [k, label] of LABELS) if (typeof src[k] === 'string' && src[k].trim()) prices[label] = src[k].trim().slice(0, 60);
  res.setHeader('Cache-Control', 'public, max-age=0, s-maxage=30');
  res.status(200).json({
    prices,
    note: 'Quote these exactly as written. A website on its own starts from the listed price and depends on what is built. Anything not listed is quoted per project by Mishael on WhatsApp.',
  });
}

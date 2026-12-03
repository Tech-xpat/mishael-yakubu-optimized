/**
 * Admin-managed prices.
 * Stored as one small JSON file in the public `portfolio` storage bucket (same approach as categories),
 * so the admin can change a price and it is live on the site, in the text assistant and in the voice
 * agent's knowledge text without a redeploy or any database change.
 * Prices are free text on purpose ("₦50,000", "from ₦120,000", "Ask for a quote").
 */
import { readCache, writeCache } from './cache';

const SUPABASE_URL =
  (import.meta as { env?: Record<string, string> }).env?.VITE_SUPABASE_URL || 'https://mmnsovgpmojjeqajbcfo.supabase.co';

export const PRICES_PATH = '_config/prices.json';
export const PRICES_URL = `${SUPABASE_URL}/storage/v1/object/public/portfolio/${PRICES_PATH}`;

export interface PriceItem {
  key: string;
  label: string;
  group: 'package' | 'addon';
  summary: string;
}

export const PRICE_ITEMS: PriceItem[] = [
  { key: 'starter', label: 'Starter Package', group: 'package', summary: '2 flyers, 2 advertisement videos, Facebook, YouTube and WhatsApp setup' },
  { key: 'mini', label: 'Mini Package', group: 'package', summary: '4 flyers, 3 advertisement videos, social media setup' },
  { key: 'growth', label: 'Growth Package', group: 'package', summary: 'Google registration, 2 physical banners, 50 printed flyers, 2 ID cards, 6 flyers, 4 advertisement videos' },
  { key: 'mega', label: 'Mega Package', group: 'package', summary: 'Google registration, 4 physical banners, 100 printed flyers, 4 ID cards, 10 flyers, 6 advertisement videos, a business website, social media setup and management' },
  { key: 'super', label: 'Super Package', group: 'package', summary: 'Everything in Mega plus full branding, full website development and administration, full SEO, all social media platforms, monthly management, business cards' },
  { key: 'website', label: 'Website (on its own)', group: 'addon', summary: 'A website built on its own, price depends on what is being built' },
  { key: 'ssd', label: 'SSD Optimization', group: 'addon', summary: 'SSD optimization' },
  { key: 'smm', label: 'Social Media Management', group: 'addon', summary: 'Social media management' },
  { key: 'idcards', label: 'ID Cards (up to 8)', group: 'addon', summary: 'Up to 8 ID cards' },
  { key: 'daily', label: '7 Social Media Posts/Flyers', group: 'addon', summary: '7 social media posts or flyers for daily posting' },
  { key: 'custom', label: 'Custom Designs', group: 'addon', summary: 'Custom designs' },
  { key: 'bizcards', label: 'Business Cards', group: 'addon', summary: 'Business cards' },
  { key: 'banners', label: 'Physical Banners', group: 'addon', summary: 'Physical banners' },
];

export type PriceMap = Record<string, string>;

/** Starting prices used until the admin saves their own in the dashboard. */
export const DEFAULT_PRICES: PriceMap = {
  starter: '₦30,000',
  mini: '₦130,000',
  growth: '₦350,000',
  mega: '₦700,000',
  super: 'From ₦2,500,000',
  website: 'From ₦150,000, depends on the website',
  ssd: '₦25,000',
  smm: '₦80,000 / month',
  idcards: '₦20,000',
  daily: '₦15,000',
  custom: 'From ₦10,000 per design',
  bizcards: '₦15,000',
  banners: '₦15,000 each',
};

function clean(raw: unknown): PriceMap {
  const out: PriceMap = {};
  if (raw && typeof raw === 'object') {
    for (const it of PRICE_ITEMS) {
      const v = (raw as Record<string, unknown>)[it.key];
      if (typeof v === 'string' && v.trim()) out[it.key] = v.trim().slice(0, 60);
    }
  }
  return out;
}

const CACHE_KEY = 'price-config';
let current: PriceMap = clean(readCache<PriceMap>(CACHE_KEY) ?? DEFAULT_PRICES);
const listeners = new Set<() => void>();

export const getPrices = (): PriceMap => current;
export const priceOf = (key: string): string | undefined => current[key];

export function setPrices(next: PriceMap) {
  current = clean(next);
  writeCache(CACHE_KEY, current);
  listeners.forEach((l) => l());
}

export function subscribePrices(fn: () => void) {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}

let loaded = false;
/** Reads the file once (or again when `fresh`). A missing file just means no prices set yet. */
export async function loadPrices(fresh = false): Promise<PriceMap> {
  if (loaded && !fresh) return current;
  loaded = true;
  try {
    const res = await fetch(`${PRICES_URL}?v=${fresh ? Date.now() : Math.floor(Date.now() / 30000)}`, {
      cache: fresh ? 'no-store' : 'default',
    });
    setPrices(res.ok ? await res.json() : DEFAULT_PRICES);
  } catch {
    /* keep cached values */
  }
  return current;
}

/** Plain-text price sentence for the assistant, or '' when no price is set. */
export function priceLine(key: string): string {
  const p = current[key];
  const label = PRICE_ITEMS.find((i) => i.key === key)?.label;
  return p && label ? ` Price: ${p}.` : '';
}

export function hasAnyPrice(): boolean {
  return Object.keys(current).length > 0;
}

/** Every price the admin has set, as a readable list. */
export function priceList(group?: PriceItem['group']): string {
  return PRICE_ITEMS.filter((i) => (!group || i.group === group) && current[i.key])
    .map((i) => `${i.label}: ${current[i.key]}`)
    .join('\n');
}

/**
 * Full knowledge text for the Thunder Phone voice agent. The admin copies this into the agent's
 * prompt/knowledge in the Thunder Phone dashboard; it always reflects the latest saved prices.
 */
export function agentKnowledge(prices: PriceMap = current): string {
  const line = (i: PriceItem) => `- ${i.label}: ${i.summary}. Price: ${prices[i.key] || 'not fixed, tell the caller Mishael will give a quote on WhatsApp'}.`;
  return `You are Mishael's Voice Assistant, the phone agent for Mishael Yakubu ("Coach Mishael") and Empire Digitals Worldwide, based in Ughelli, Delta State, Nigeria. You speak for Mishael. Be warm, brief and clear; speak in short sentences, like a friendly professional on a phone call. Never claim to be human if asked; say you are Mishael's AI voice assistant.

ABOUT
Mishael Yakubu builds websites, WhatsApp bots, AI automation, flyers, branding and video for businesses. Most work is done online and over WhatsApp, so clients can work with him from anywhere.

DIGITAL SERVICES & PACKAGES (each level includes more than the last)
${PRICE_ITEMS.filter((i) => i.group === 'package').map(line).join('\n')}

ADDITIONAL SERVICES
${PRICE_ITEMS.filter((i) => i.group === 'addon').map(line).join('\n')}

DELIVERY
Designs and projects are delivered within 24 hours, depending on project scope.

HOW TO GIVE PRICES
- Quote only the prices listed above, exactly as written. Never invent, round, discount or negotiate a price.
- If a price says "not fixed", or the caller wants something custom or a discount, say Mishael will confirm it personally on WhatsApp.
- If asked to compare packages, recommend the smallest package that covers what the caller needs.

CONTACT
- Calls, WhatsApp chats and package enquiries: 0814 265 6848
- Customer care: 0708 675 7575
- Email: empiredigitalsworldwide@gmail.com
- Website: www.mishael.space

RULES
- Stay on Mishael's services. For anything else, politely steer back or offer WhatsApp.
- To start a project, ask what business they run and which package interests them, then tell them to message Mishael on WhatsApp 0814 265 6848.
- Do not take payments or promise things not listed here.`;
}

import { useSyncExternalStore } from 'react';
/** React hook: re-renders when prices load or change. Starts loading on first use. */
export function usePrices(): PriceMap {
  if (typeof window !== 'undefined') void loadPrices();
  return useSyncExternalStore(subscribePrices, getPrices, getPrices);
}

import { useEffect, useState } from 'react';
import { Check, Copy, Loader2 } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { PRICES_PATH, PRICE_ITEMS, agentKnowledge, loadPrices, setPrices, type PriceMap } from '../../lib/prices';

const field =
  'w-full px-4 py-3 bg-black/40 border border-white/15 rounded-xl outline-none focus:border-white/40 text-white text-base';

/** Admin tool: set the price of every package and add-on. Saved prices go live on the site, the text assistant and the voice agent text. */
export default function AdminPrices() {
  const [vals, setVals] = useState<PriceMap>({});
  const [saved, setSaved] = useState<PriceMap>({});
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    loadPrices(true).then((p) => {
      setVals(p);
      setSaved(p);
    });
  }, []);

  const dirty = PRICE_ITEMS.some((i) => (vals[i.key] || '').trim() !== (saved[i.key] || ''));

  const save = async () => {
    setBusy(true);
    setNote('Saving...');
    const next: PriceMap = {};
    for (const i of PRICE_ITEMS) if ((vals[i.key] || '').trim()) next[i.key] = vals[i.key].trim();
    const body = new Blob([JSON.stringify(next)], { type: 'application/json' });
    const { error } = await supabase.storage
      .from('portfolio')
      .upload(PRICES_PATH, body, { upsert: true, contentType: 'application/json', cacheControl: '30' });
    setBusy(false);
    if (error) return setNote('Could not save: ' + error.message);
    setPrices(next);
    setSaved(next);
    setNote('Saved. Prices are live on the site and in the assistant. Copy the agent text below into Thunder Phone to update the voice agent.');
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(agentKnowledge(vals));
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setNote('Could not copy. Press and hold the text below to select it.');
    }
  };

  const group = (g: 'package' | 'addon', title: string) => (
    <div>
      <p className="mono-label mb-3">{title}</p>
      <div className="space-y-3">
        {PRICE_ITEMS.filter((i) => i.group === g).map((i) => (
          <label key={i.key} className="block">
            <span className="mb-1 block font-body text-sm text-white/80">{i.label}</span>
            <input
              value={vals[i.key] || ''}
              onChange={(e) => setVals((v) => ({ ...v, [i.key]: e.target.value }))}
              placeholder="e.g. ₦50,000 (empty = ask for a quote)"
              maxLength={60}
              className={field}
            />
          </label>
        ))}
      </div>
    </div>
  );

  return (
    <div className="space-y-6">
      <p className="font-body text-sm text-white/60">
        Type any text, such as ₦50,000 or from ₦120,000. Leave a box empty to show no price and let people ask for a quote.
      </p>
      {group('package', 'Packages')}
      {group('addon', 'Additional services')}
      <button
        onClick={save}
        disabled={busy || !dirty}
        className="key-btn flex w-full items-center justify-center gap-2 bg-white px-6 py-3.5 font-body text-sm font-semibold uppercase tracking-wider text-black disabled:opacity-50"
      >
        {busy ? <Loader2 size={16} className="animate-spin" /> : <Check size={16} />} Save prices
      </button>
      {note && <p className="font-body text-sm text-white/70" role="status">{note}</p>}

      <div className="border-t border-white/10 pt-5">
        <p className="mono-label mb-2">Voice agent knowledge</p>
        <p className="mb-3 font-body text-sm text-white/60">
          Paste this into your agent's instructions in Thunder Phone. It contains the packages, services, delivery, contacts and your current prices. Copy it again after you change a price.
        </p>
        <button onClick={copy} className="key-btn mb-3 flex w-full items-center justify-center gap-2 border border-white/30 px-6 py-3 font-body text-sm font-semibold uppercase tracking-wider text-white">
          {copied ? <Check size={16} /> : <Copy size={16} />} {copied ? 'Copied' : 'Copy agent text'}
        </button>
        <textarea readOnly value={agentKnowledge(vals)} rows={8} className={`${field} font-mono text-xs`} aria-label="Voice agent knowledge text" />
      </div>
    </div>
  );
}

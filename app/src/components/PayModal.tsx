import { useEffect, useState } from 'react';
import { CreditCard, Loader2, X } from 'lucide-react';
import { whatsappUrl } from '../lib/contact';
import { track } from '../lib/analytics';

let enabled: Promise<boolean> | null = null;
/** Online payment shows only once Flutterwave keys are set on the server. */
const payEnabled = () => (enabled ??= fetch('/api/pay').then((r) => (r.ok ? r.json() : { enabled: false })).then((j) => !!j.enabled).catch(() => false));

const isFixed = (p?: string) => !!p && /^\s*₦?\s*[\d,]+\s*$/.test(p);

export function PayButton({ pkg, title, price }: { pkg: string; title: string; price?: string }) {
  const [on, setOn] = useState(false);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (['starter', 'mini', 'growth'].includes(pkg) && isFixed(price)) void payEnabled().then(setOn);
  }, [pkg, price]);
  if (!on) return null;
  return (
    <>
      <button
        type="button"
        onClick={() => { track('pay_open'); setOpen(true); }}
        className="key-btn inline-flex items-center justify-center gap-2.5 self-stretch px-6 py-3.5 font-body text-sm font-semibold uppercase tracking-wider md:self-start"
      >
        <CreditCard size={18} />
        <span>Pay {price} online</span>
      </button>
      {open && <PayModal pkg={pkg} title={title} price={price!} onClose={() => setOpen(false)} />}
    </>
  );
}

function PayModal({ pkg, title, price, onClose }: { pkg: string; title: string; price: string; onClose: () => void }) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [onClose]);

  const go = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setErr('');
    try {
      const r = await fetch('/api/pay', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ package: pkg, name, email }) });
      const j = await r.json();
      if (j.ok && j.link) window.location.href = j.link;
      else setErr(j.message || 'Could not start the payment.');
    } catch {
      setErr('Network problem. Please try again.');
    }
    setBusy(false);
  };

  const input = 'w-full border border-white/25 bg-black/40 px-3 py-3 font-body text-sm text-white outline-none focus:border-white';
  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 p-4" role="dialog" aria-modal="true" aria-label={`Pay for ${title}`}>
      <form onSubmit={go} className="relative w-full max-w-sm border border-white/20 bg-neutral-950 p-6">
        <button type="button" onClick={onClose} aria-label="Close" className="absolute right-3 top-3 text-white/60 hover:text-white"><X size={20} /></button>
        <p className="mono-label mb-1">Secure payment</p>
        <h3 className="mb-1 font-display text-2xl font-bold text-white">{title}</h3>
        <p className="mb-5 font-body text-lg text-white/80">{price}</p>
        <label className="mb-3 block font-body text-xs text-white/60">Your name
          <input className={`${input} mt-1`} value={name} onChange={(e) => setName(e.target.value)} required maxLength={80} autoComplete="name" />
        </label>
        <label className="mb-4 block font-body text-xs text-white/60">Email for your receipt
          <input className={`${input} mt-1`} type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="email" />
        </label>
        {err && <p className="mb-3 font-body text-sm text-red-300">{err} <a className="underline" href={whatsappUrl(`Hello Mishael, I want the ${title} but online payment failed.`)} target="_blank" rel="noopener noreferrer">Use WhatsApp</a></p>}
        <button disabled={busy} className="key-btn flex w-full items-center justify-center gap-2 px-6 py-3.5 font-body text-sm font-semibold uppercase tracking-wider disabled:opacity-60">
          {busy ? <Loader2 size={18} className="animate-spin" /> : <CreditCard size={18} />}
          <span>Continue to payment</span>
        </button>
        <p className="mt-3 text-center font-body text-[11px] text-white/45">Card, bank transfer or USSD, handled by Flutterwave.</p>
      </form>
    </div>
  );
}

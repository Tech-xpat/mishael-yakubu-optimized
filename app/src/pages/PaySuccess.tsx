import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CheckCircle2, Loader2, XCircle } from 'lucide-react';
import { whatsappUrl } from '../lib/contact';
import { useSeo } from '../lib/seo';

type State = { s: 'loading' } | { s: 'ok'; pkg: string; amount: number; name: string } | { s: 'fail' };

export default function PaySuccess() {
  useSeo({ title: 'Payment | Mishael Yakubu', description: 'Payment status', path: '/pay/success', noindex: true });
  const [q] = useSearchParams();
  const [st, setSt] = useState<State>({ s: 'loading' });

  useEffect(() => {
    const id = q.get('transaction_id');
    if (q.get('status') === 'cancelled' || !id) return setSt({ s: 'fail' });
    fetch(`/api/pay-verify?transaction_id=${encodeURIComponent(id)}`)
      .then((r) => r.json())
      .then((j) => setSt(j.ok ? { s: 'ok', pkg: j.package, amount: j.amount, name: j.name } : { s: 'fail' }))
      .catch(() => setSt({ s: 'fail' }));
  }, [q]);

  return (
    <main className="flex min-h-screen items-center justify-center bg-black px-6 text-center text-white">
      <div className="max-w-md">
        {st.s === 'loading' && <Loader2 className="mx-auto animate-spin" size={40} />}
        {st.s === 'ok' && (
          <>
            <CheckCircle2 className="mx-auto mb-4" size={48} />
            <h1 className="mb-2 font-display text-3xl font-bold">Payment received</h1>
            <p className="mb-6 font-body text-white/70">Thank you{st.name ? `, ${st.name.split(' ')[0]}` : ''}. {st.pkg} (₦{Number(st.amount).toLocaleString()}) is confirmed. Message Mishael on WhatsApp so work can start right away.</p>
            <a href={whatsappUrl(`Hello Mishael, I just paid for the ${st.pkg}. Let's get started.`)} target="_blank" rel="noopener noreferrer" className="key-btn key-btn-wa inline-block px-6 py-3.5 font-body text-sm font-semibold uppercase tracking-wider">Message Mishael on WhatsApp</a>
          </>
        )}
        {st.s === 'fail' && (
          <>
            <XCircle className="mx-auto mb-4" size={48} />
            <h1 className="mb-2 font-display text-3xl font-bold">Payment not completed</h1>
            <p className="mb-6 font-body text-white/70">No charge was confirmed. You can try again, or message Mishael to pay another way.</p>
            <Link to="/services" className="underline">Back to packages</Link>
          </>
        )}
      </div>
    </main>
  );
}

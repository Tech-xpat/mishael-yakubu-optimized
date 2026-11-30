import { Suspense, lazy, useEffect, useState } from 'react';
import { Phone, X } from 'lucide-react';
import { OPEN_EVENT, TP_KEY } from '../lib/agentCall';
import { WHATSAPP_DISPLAY, PHONE_TEL, whatsappUrl } from '../lib/contact';

const AgentCall = lazy(() => import('./AgentCall'));

/** Full call screen. Opens from any call button and starts ringing the agent straight away. */
export default function CallAgentModal() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const on = () => setOpen(true);
    window.addEventListener(OPEN_EVENT, on);
    return () => window.removeEventListener(OPEN_EVENT, on);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [open]);

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[9000] flex items-end justify-center bg-black/70 p-0 backdrop-blur-sm sm:items-center sm:p-6" onClick={() => setOpen(false)}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Call Mishael's AI voice agent"
        onClick={(e) => e.stopPropagation()}
        className="assistant-in relative flex h-[min(560px,92dvh)] w-full max-w-[380px] flex-col overflow-hidden rounded-t-3xl border-2 border-[#2a3942] bg-[#0b141a] sm:rounded-3xl"
        style={{ boxShadow: '8px 8px 0 0 rgb(var(--key-shadow))' }}
      >
        <button data-no-press onClick={() => setOpen(false)} aria-label="Close call" className="absolute right-3 top-3 z-10 rounded-full p-2 text-[#8696a0] hover:bg-white/10 hover:text-white">
          <X size={20} />
        </button>
        {TP_KEY ? (
          <Suspense fallback={<p className="m-auto font-body text-xs text-[#8696a0]">Connecting…</p>}>
            <AgentCall publishableKey={TP_KEY} autoStart />
          </Suspense>
        ) : (
          <div className="m-auto px-6 text-center">
            <Phone size={30} className="mx-auto mb-4 text-[#8696a0]" />
            <p className="font-display text-lg font-bold text-[#e9edef]">Voice agent is almost ready</p>
            <p className="mt-2 font-body text-xs text-[#8696a0]">Call {WHATSAPP_DISPLAY} meanwhile.</p>
            <a href={PHONE_TEL} className="mt-4 inline-block rounded-full bg-[#00a884] px-5 py-2.5 font-body text-xs font-semibold text-[#0b141a]">Call now</a>
            <a href={whatsappUrl('Hello Mishael, I would like to talk about your packages.')} target="_blank" rel="noopener noreferrer" className="ml-2 inline-block rounded-full border border-[#2a3942] px-5 py-2.5 font-body text-xs font-semibold text-[#e9edef]">WhatsApp</a>
          </div>
        )}
      </div>
    </div>
  );
}

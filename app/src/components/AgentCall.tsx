import { useEffect, useRef, useState } from 'react';
import { Volume2 } from 'lucide-react';
import { Mic, MicOff, Phone, PhoneOff, Loader2 } from 'lucide-react';
import { useThunderPhone } from '@thunderphone/widget';

/**
 * Live voice call with Mishael's AI agent, powered by Thunder Phone.
 * Loaded only when a visitor opens the call tab (the voice library is large).
 * The publishable key is browser-safe: it is locked to the allowed domains in the Thunder Phone dashboard.
 */
export default function AgentCall({ publishableKey, onState, autoStart }: { publishableKey: string; onState?: (s: string) => void; autoStart?: boolean }) {
  const phone = useThunderPhone({
    publishableKey,
    ringtone: true,
    onConnect: () => onState?.('connected'),
    onDisconnect: () => onState?.('ended'),
    onError: () => onState?.('error'),
  });
  const started = useRef(false);
  const { connect, disconnect } = phone;
  useEffect(() => {
    if (autoStart && !started.current) {
      started.current = true;
      connect();
    }
    return () => disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const live = phone.state === 'connected';
  // Phones block audio that starts without a fresh tap. If the agent's voice is blocked, offer one tap to unlock it.
  const [blocked, setBlocked] = useState(false);
  useEffect(() => {
    if (!live) return setBlocked(false);
    const t = window.setInterval(() => {
      const els = Array.from(document.querySelectorAll('audio'));
      const stuck = els.some((a) => a.srcObject && a.paused);
      setBlocked(stuck);
      if (stuck) els.forEach((a) => a.srcObject && a.paused && a.play().catch(() => {}));
    }, 800);
    return () => window.clearInterval(t);
  }, [live]);
  const unlock = () => {
    document.querySelectorAll('audio').forEach((a) => {
      a.muted = false;
      a.volume = 1;
      if (a.srcObject) a.play().then(() => setBlocked(false)).catch(() => {});
    });
  };
  const connecting = phone.state === 'connecting';

  const status =
    phone.state === 'connecting' ? 'Calling…'
    : live ? (phone.isMuted ? 'Connected · muted' : 'Connected · speak now')
    : phone.state === 'error' ? 'Could not connect'
    : phone.state === 'disconnected' ? 'Call ended'
    : 'Tap to call';

  return (
    <div className="flex h-full flex-col items-center justify-center px-5 text-center">
      <div className="relative mb-6">
        {live && <span className="absolute inset-0 animate-ping rounded-full bg-[#00a884]/30" aria-hidden="true" />}
        <img src="/assistant.webp" alt="" width={96} height={96} className="relative h-24 w-24 rounded-full object-cover ring-2 ring-[#2a3942]" />
      </div>
      <p className="font-display text-xl font-bold text-[#e9edef]">Mishael's Voice Agent</p>
      <p className="mt-1 font-body text-xs text-[#8696a0]" role="status" aria-live="polite">{status}</p>
      {phone.state === 'error' && (
        <p className="mt-2 font-body text-[11px] leading-snug text-[#f2a1a1]">
          {phone.error || 'Allow microphone access and try again.'}
        </p>
      )}
      <p className="mt-5 max-w-[220px] font-body text-[12px] leading-snug text-[#8696a0]">
        Ask about packages, prices, features or delivery. It answers for Empire Digitals Worldwide.
      </p>

      {blocked && (
        <button onClick={unlock} data-no-press className="key-btn mt-5 flex items-center gap-2 rounded-full px-5 py-2.5 font-body text-xs font-bold uppercase tracking-wider">
          <Volume2 size={16} /> Tap to hear the agent
        </button>
      )}
      <div className="mt-7 flex items-center gap-4">
        {live && (
          <button data-no-press onClick={phone.toggleMute} aria-label={phone.isMuted ? 'Unmute microphone' : 'Mute microphone'} className="flex h-12 w-12 items-center justify-center rounded-full bg-[#2a3942] text-[#e9edef]">
            {phone.isMuted ? <MicOff size={20} /> : <Mic size={20} />}
          </button>
        )}
        <button
          onClick={() => (live || connecting ? phone.disconnect() : phone.connect())}
          aria-label={live || connecting ? 'End call' : 'Start call'}
          className={`flex h-16 w-16 items-center justify-center rounded-full text-white ${live || connecting ? 'bg-[#e5484d]' : 'bg-[#00a884]'}`}
        >
          {connecting ? <Loader2 size={26} className="animate-spin" /> : live ? <PhoneOff size={26} /> : <Phone size={26} />}
        </button>
      </div>
      {phone.audio}
    </div>
  );
}

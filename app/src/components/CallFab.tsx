import { Phone } from 'lucide-react';
import { openAgentCall } from '../lib/agentCall';

/** Always-visible call button: bottom-left, raised key style with a ringing animation. Tap = the AI agent picks up. */
export default function CallFab() {
  return (
    <button
      type="button"
      onClick={openAgentCall}
      aria-label="Call Mishael's AI agent"
      className="key-btn call-fab group fixed left-4 z-[61] flex items-center gap-2.5 rounded-full py-3 pl-3.5 pr-4 font-body text-xs font-bold uppercase tracking-wider sm:left-6"
      style={{ bottom: 'max(1rem, env(safe-area-inset-bottom))' }}
    >
      <span className="call-ring relative flex h-8 w-8 items-center justify-center rounded-full bg-black text-white">
        <Phone size={16} fill="currentColor" className="call-shake" />
      </span>
      <span>Call AI agent</span>
    </button>
  );
}

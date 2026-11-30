/** Opening the live AI voice call from anywhere on the site (floating button, chat header, demo section). */
export const TP_KEY = (import.meta.env.VITE_THUNDERPHONE_PUBLISHABLE_KEY as string | undefined) || '';
export const OPEN_EVENT = 'agent-call:open';
export const openAgentCall = () => window.dispatchEvent(new Event(OPEN_EVENT));

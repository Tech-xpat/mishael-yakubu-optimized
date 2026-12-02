import { track } from './analytics';
/** Opening the live AI voice call from anywhere on the site (floating button, chat header, demo section). */
/** Publishable key: safe in the browser, locked to the allowed domains in the Thunder Phone dashboard. */
export const TP_KEY = 'pk_live_f2c5e571bbec558b7823b02c2931bfdf';
export const OPEN_EVENT = 'agent-call:open';
export const openAgentCall = () => {
  track('call_agent_open');
  window.dispatchEvent(new Event(OPEN_EVENT));
};

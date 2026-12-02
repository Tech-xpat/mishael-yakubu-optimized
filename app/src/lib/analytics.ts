/** Vercel Web Analytics without a package: turn it on in Vercel (Project, Analytics) and this starts reporting. */
type VA = (kind: string, data?: unknown) => void;
declare global {
  interface Window {
    va?: VA;
    vaq?: unknown[];
  }
}

export function startAnalytics() {
  if (typeof document === 'undefined' || document.getElementById('va-script')) return;
  window.va =
    window.va ||
    function (...args: unknown[]) {
      (window.vaq = window.vaq || []).push(args);
    };
  const s = document.createElement('script');
  s.id = 'va-script';
  s.defer = true;
  s.src = '/_vercel/insights/script.js';
  document.head.appendChild(s);
}

/** Count a custom action, such as a call button tap. Never throws. */
export function track(name: string) {
  try {
    window.va?.('event', { name });
  } catch {
    /* ignore */
  }
}

import { toUserMessage } from '../utils/errors';

let host: HTMLElement | null = null;

function ensureHost(): HTMLElement {
  if (host && document.body.contains(host)) return host;
  host = document.createElement('div');
  host.className = 'toast-host';
  host.setAttribute('aria-live', 'polite');
  host.setAttribute('aria-relevant', 'additions');
  document.body.appendChild(host);
  return host;
}

export function showToast(
  message: string,
  tone: 'info' | 'success' | 'error' = 'info',
  timeoutMs = 4200,
): void {
  const root = ensureHost();
  const el = document.createElement('div');
  el.className = `toast toast--${tone}`;
  el.setAttribute('role', tone === 'error' ? 'alert' : 'status');
  el.textContent = message;
  root.appendChild(el);

  window.setTimeout(() => {
    el.classList.add('toast--hide');
    window.setTimeout(() => el.remove(), 280);
  }, timeoutMs);
}

export function showError(error: unknown, fallback?: string): void {
  showToast(toUserMessage(error, fallback), 'error');
}

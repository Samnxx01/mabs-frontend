import { useCallback, useEffect, useRef, useState } from 'react';

type TurnstileApi = {
  ready: (callback: () => void) => void;
  render: (element: HTMLElement, options: Record<string, unknown>) => string;
  remove: (id: string) => void;
};
declare global { interface Window { turnstile?: TurnstileApi } }
const sitekey = String(import.meta.env.SiteKey || '').trim();
const required = Boolean(sitekey);
let loader: Promise<TurnstileApi> | undefined;

function loadTurnstile(): Promise<TurnstileApi> {
  if (window.turnstile) return Promise.resolve(window.turnstile);
  if (loader) return loader;
  loader = new Promise<TurnstileApi>((resolve, reject) => {
    const script = document.createElement('script');
    const fail = () => { clearTimeout(timer); script.remove(); reject(new Error('Turnstile no disponible')); };
    const timer = window.setTimeout(fail, 15000);
    script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
    // Sin async/defer: Cloudflare lanza error si se usa con turnstile.ready().
    // Con render=explicit, tras onload la API ya está lista para render().
    script.async = false;
    script.onerror = fail;
    script.onload = () => {
      if (!window.turnstile) return fail();
      clearTimeout(timer);
      resolve(window.turnstile);
    };
    document.head.appendChild(script);
  }).catch(error => { loader = undefined; throw error; });
  return loader;
}

function TurnstileWidget({ action, onToken, onRetry }: {
  action: string; onToken: (token: string) => void; onRetry: () => void;
}) {
  const container = useRef<HTMLDivElement>(null);
  const [message, setMessage] = useState('Preparando verificación de seguridad…');
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let cancelled = false;
    let api: TurnstileApi | undefined;
    let widgetId: string | undefined;
    const unavailable = () => {
      if (cancelled) return;
      onToken(''); setFailed(true);
      setMessage('No pudimos cargar la verificación. Revisa tu conexión y vuelve a intentar.');
    };
    if (!sitekey) { unavailable(); return; }
    void loadTurnstile().then(instance => {
      if (cancelled || !container.current) return;
      api = instance;
      widgetId = api.render(container.current, {
        sitekey, action, theme: 'auto', size: 'flexible', 'response-field': false,
        callback: (token: string) => { if (!cancelled) { onToken(token); setMessage('Verificación completada.'); setFailed(false); } },
        'expired-callback': () => { if (!cancelled) { onToken(''); setMessage('La verificación expiró. Complétala de nuevo.'); } },
        'timeout-callback': unavailable,
        'error-callback': unavailable,
      });
    }).catch(unavailable);
    return () => { cancelled = true; if (api && widgetId !== undefined) api.remove(widgetId); };
  }, [action, onToken]);
  return <div className="space-y-2" aria-label="Verificación de seguridad">
    <div ref={container} />
    <p className="text-xs text-muted-foreground" role="status" aria-live="polite">{message}</p>
    {failed && <button type="button" onClick={onRetry} className="text-xs text-primary underline">Reintentar verificación</button>}
  </div>;
}

export type TurnstileAction = 'login' | 'register' | 'password-recovery' | 'membership-payment' | 'checkout-payment';

export function useTurnstile(action: TurnstileAction) {
  const [token, setToken] = useState('');
  const [revision, setRevision] = useState(0);
  const reset = useCallback(() => { setToken(''); setRevision(value => value + 1); }, []);
  return {
    token, reset, ready: !required || Boolean(token),
    widget: required ? <TurnstileWidget key={revision} action={action} onToken={setToken} onRetry={reset} /> : null,
  };
}

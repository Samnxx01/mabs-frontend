import { useCallback, useEffect, useRef, useState } from 'react';
import { useCaptchaActivo } from '@/app/modules/captcha/hooks/useCaptchaActivo';
import { useConfiguracionPublica } from '@/app/hooks/useConfiguracionPublica';

type TurnstileApi = {
  ready: (callback: () => void) => void;
  render: (element: HTMLElement, options: Record<string, unknown>) => string;
  remove: (id: string) => void;
};
declare global { interface Window { turnstile?: TurnstileApi } }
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

/** Estados de la verificación Cloudflare. `pendiente` = aún no se montó el widget o se reinició. */
export type TurnstileStatus = 'deshabilitada' | 'pendiente' | 'cargando' | 'verificada' | 'expirada' | 'error';

const MENSAJES: Record<Exclude<TurnstileStatus, 'deshabilitada'>, string> = {
  pendiente: 'Completa la verificación de seguridad.',
  cargando: 'Preparando verificación de seguridad…',
  verificada: 'Verificación completada.',
  expirada: 'La verificación expiró. Complétala de nuevo.',
  error: 'No pudimos cargar la verificación. Revisa tu conexión y vuelve a intentar.',
};

function TurnstileWidget({ sitekey, action, onToken, onRetry, onStatus, compact = false }: {
  sitekey: string; action: string; onToken: (token: string) => void; onRetry: () => void;
  onStatus?: (status: TurnstileStatus) => void;
  /** Sin mensaje ni botón de reintento: los muestra quien lo contiene (p. ej. el modal). */
  compact?: boolean;
}) {
  const container = useRef<HTMLDivElement>(null);
  const [status, setStatusLocal] = useState<TurnstileStatus>('cargando');
  const setStatus = useCallback((next: TurnstileStatus) => { setStatusLocal(next); onStatus?.(next); }, [onStatus]);
  useEffect(() => {
    let cancelled = false;
    let api: TurnstileApi | undefined;
    let widgetId: string | undefined;
    const unavailable = () => {
      if (cancelled) return;
      onToken(''); setStatus('error');
    };
    // eslint-disable-next-line react-hooks/set-state-in-effect -- El estado del widget refleja un sistema externo (script y widget de Turnstile): se reinicia a «cargando» y se notifica al padre al montar o recrear el widget.
    setStatus('cargando');
    if (!sitekey) { unavailable(); return; }
    void loadTurnstile().then(instance => {
      if (cancelled || !container.current) return;
      api = instance;
      widgetId = api.render(container.current, {
        sitekey, action, theme: 'auto', size: 'flexible', 'response-field': false,
        callback: (token: string) => { if (!cancelled) { onToken(token); setStatus('verificada'); } },
        'expired-callback': () => { if (!cancelled) { onToken(''); setStatus('expirada'); } },
        'timeout-callback': unavailable,
        'error-callback': unavailable,
      });
      setStatus('pendiente');
    }).catch(unavailable);
    return () => { cancelled = true; if (api && widgetId !== undefined) api.remove(widgetId); };
  }, [sitekey, action, onToken, setStatus]);
  return <div className="space-y-2" aria-label="Verificación de seguridad">
    <div ref={container} />
    {!compact && <p className="text-xs text-muted-foreground" role="status" aria-live="polite">{MENSAJES[status as Exclude<TurnstileStatus, 'deshabilitada'>]}</p>}
    {!compact && status === 'error' && <button type="button" onClick={onRetry} className="text-xs text-primary underline">Reintentar verificación</button>}
  </div>;
}

export type TurnstileAction = 'login' | 'register' | 'password-recovery' | 'membership-payment' | 'checkout-payment';

export function useTurnstile(action: TurnstileAction) {
  const [token, setToken] = useState('');
  const [revision, setRevision] = useState(0);
  const [estadoWidget, setStatus] = useState<TurnstileStatus>('pendiente');
  // Hace falta SiteKey y que el interruptor de parametrización esté encendido.
  const activo = useCaptchaActivo();
  const { siteKey: sitekey, cargada } = useConfiguracionPublica();
  const required = Boolean(sitekey) && activo;
  const status: TurnstileStatus = required ? estadoWidget : 'deshabilitada';
  // El widget puede estar desmontado (modal cerrado): al reiniciar se vuelve a «pendiente» sin esperarlo.
  const reset = useCallback(() => { setToken(''); setRevision(value => value + 1); setStatus('pendiente'); }, []);
  return {
    // Mientras llega la configuración del backend no se da por lista una verificación que quizá se exija.
    token, reset, ready: required ? Boolean(token) : cargada || !activo,
    /** `false` sin SiteKey o con el captcha desactivado: no se pide verificación. */
    enabled: required,
    status,
    message: required ? MENSAJES[status as Exclude<TurnstileStatus, 'deshabilitada'>] : '',
    widget: required ? <TurnstileWidget key={revision} sitekey={sitekey} action={action} onToken={setToken} onRetry={reset} onStatus={setStatus} /> : null,
    /** Widget sin textos propios, para mostrarlo dentro de CloudflareVerificacionModal. */
    modalWidget: required ? <TurnstileWidget key={revision} sitekey={sitekey} action={action} onToken={setToken} onRetry={reset} onStatus={setStatus} compact /> : null,
  };
}

export type TurnstileGate = ReturnType<typeof useTurnstile>;

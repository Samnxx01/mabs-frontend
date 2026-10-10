import { useEffect, useRef, useState } from 'react';

type GoogleIdentity = {
    initialize: (options: { client_id: string; callback: (response: { credential?: string }) => void }) => void;
    renderButton: (element: HTMLElement, options: Record<string, unknown>) => void;
};
const getIdentity = (): GoogleIdentity | undefined =>
    (window as Window & { google?: { accounts?: { id?: GoogleIdentity } } }).google?.accounts?.id;
let loadingScript: Promise<GoogleIdentity> | null = null;
const loadIdentity = (): Promise<GoogleIdentity> => {
    const existing = getIdentity();
    if (existing) return Promise.resolve(existing);
    if (loadingScript) return loadingScript;
    loadingScript = new Promise<GoogleIdentity>((resolve, reject) => {
        const script = document.createElement('script');
        script.src = 'https://accounts.google.com/gsi/client';
        script.async = true;
        script.onload = () => {
            const identity = getIdentity();
            if (identity) resolve(identity);
            else reject(new Error('Google no pudo inicializarse.'));
        };
        script.onerror = () => reject(new Error('No se pudo conectar con Google.'));
        document.head.appendChild(script);
    }).catch((error) => { loadingScript = null; throw error; });
    return loadingScript;
};

export function GoogleSignInButton({ disabled, onCredential }: {
    disabled: boolean;
    onCredential: (credential: string) => void;
}) {
    const container = useRef<HTMLDivElement>(null);
    const callback = useRef(onCredential);
    const busy = useRef(disabled);
    callback.current = onCredential;
    busy.current = disabled;
    const [error, setError] = useState('');
    const clientId = String(import.meta.env.VITE_GOOGLE_CLIENT_ID || '').trim();
    useEffect(() => {
        console.info('[MABS][GoogleLogin] CONFIGURACION', {
            origin: window.location.origin,
            clientId: clientId || '(sin configurar)',
            modo: import.meta.env.MODE,
        });
        if (!clientId) {
            console.error('[MABS][GoogleLogin] Falta VITE_GOOGLE_CLIENT_ID. Reinicia Vite despues de configurar .env.');
            return;
        }
        console.info('[MABS][GoogleLogin] Si Google muestra origin_mismatch, autoriza este origin en ESTE clientId en Google Cloud y guarda. Ese bloqueo no llega al backend.');
        let active = true;
        loadIdentity().then((identity) => {
            if (!active || !container.current) return;
            console.info('[MABS][GoogleLogin] SDK_CARGADO');
            identity.initialize({
                client_id: clientId,
                callback: ({ credential }) => {
                    console.info('[MABS][GoogleLogin] RESPUESTA_GOOGLE', {
                        credencialRecibida: Boolean(credential),
                        componenteActivo: active,
                        ocupado: busy.current,
                    });
                    if (active && !busy.current && credential) callback.current(credential);
                },
            });
            container.current.replaceChildren();
            identity.renderButton(container.current, {
                type: 'standard', theme: 'outline', size: 'large', text: 'signin_with', locale: 'es',
                click_listener: () => console.info('[MABS][GoogleLogin] BOTON_PULSADO', {
                    origin: window.location.origin, clientId,
                }),
            });
        }).catch(() => {
            console.error('[MABS][GoogleLogin] ERROR_CARGA_SDK: no se pudo cargar o inicializar Google Identity Services.');
            if (active) setError('No se pudo cargar el acceso con Google. Recarga la pagina para reintentar.');
        });
        return () => { active = false; };
    }, [clientId]);
    if (!clientId) return null;
    return <div className="flex flex-col items-center gap-2">
        <div ref={container} inert={disabled} aria-disabled={disabled} />
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
    </div>;
}

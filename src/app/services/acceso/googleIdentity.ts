/**
 * Carga del SDK de Google Identity Services.
 */
export type GoogleIdentity = {
    initialize: (options: { client_id: string; callback: (response: { credential?: string }) => void }) => void;
    renderButton: (element: HTMLElement, options: Record<string, unknown>) => void;
};
const getIdentity = (): GoogleIdentity | undefined =>
    (window as Window & { google?: { accounts?: { id?: GoogleIdentity } } }).google?.accounts?.id;
let loadingScript: Promise<GoogleIdentity> | null = null;
/** Inyecta el script una sola vez; si falla, el siguiente intento vuelve a pedirlo. */
export const loadIdentity = (): Promise<GoogleIdentity> => {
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

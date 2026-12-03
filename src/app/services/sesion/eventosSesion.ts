/**
 * Nombres y aviso de los cambios de sesión entre vistas y pestañas, sacados de AuthProvider
 * (§ Componentes sin lógica). La suscripción vive en `hooks/sesion/useSincronizacionSesion`.
 */
export const EVENTO_SESION_CAMBIADA = 'mabs-auth-changed';
export const CANAL_SESION = 'mabs-auth-session';

/** Avisa el login/logout a esta pestaña (evento de window) y a las demás (BroadcastChannel). */
export const notifyAuthChanged = (type: 'LOGIN' | 'LOGOUT'): void => {
    window.dispatchEvent(new CustomEvent(EVENTO_SESION_CAMBIADA, { detail: { type } }));
    if ('BroadcastChannel' in window) {
        const channel = new BroadcastChannel(CANAL_SESION);
        channel.postMessage({ type, at: Date.now() });
        channel.close();
    }
};

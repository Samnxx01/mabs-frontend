/**
 * Sincroniza login/logout con otras pestañas y con vistas públicas abiertas, sin recargar
 * (§ Componentes sin lógica; antes dentro de AuthProvider).
 */
import { useEffect, type MutableRefObject } from 'react';
import { clearSessionCaches } from '@/app/services/routeService';
import { conectarSocket, desconectadoUsu } from '@/app/socket';
import { CANAL_SESION, EVENTO_SESION_CAMBIADA } from '@/app/services/sesion/eventosSesion';
import { leerSesionGuardada } from '@/app/services/sesion/usuarioSesionStorage';
import type { User } from '@/types/common';

type Destino = {
    /** Se incrementa en cada cambio para descartar respuestas de la sesión anterior. */
    sessionEpoch: MutableRefObject<number>;
    setToken: (token: string | null) => void;
    setUser: (user: User | null) => void;
};

/** Se suscribe una sola vez: `destino` solo trae un ref y setters estables. */
export function useSincronizacionSesion({ sessionEpoch, setToken, setUser }: Destino): void {
    useEffect(() => {
        const syncFromStorage = (): void => {
            const { nextToken, nextUser } = leerSesionGuardada();

            sessionEpoch.current += 1;
            setToken(nextToken);
            setUser(nextToken ? nextUser : null);
            // Las cachés dependen de quién está dentro: se vacían en cada cambio de sesión.
            clearSessionCaches();
            if (nextToken && nextUser) {
                desconectadoUsu();
                conectarSocket();
            } else {
                desconectadoUsu();
            }
        };

        const onStorage = (event: StorageEvent): void => {
            if (event.key === 'token' || event.key === 'mabs_sesion' || event.key === 'user' || event.key === null) syncFromStorage();
        };
        const onLocalAuth = (): void => syncFromStorage();
        const channel = 'BroadcastChannel' in window ? new BroadcastChannel(CANAL_SESION) : null;
        if (channel) channel.onmessage = syncFromStorage;

        window.addEventListener('storage', onStorage);
        window.addEventListener(EVENTO_SESION_CAMBIADA, onLocalAuth);
        return () => {
            window.removeEventListener('storage', onStorage);
            window.removeEventListener(EVENTO_SESION_CAMBIADA, onLocalAuth);
            channel?.close();
        };
    }, [sessionEpoch, setToken, setUser]);
}

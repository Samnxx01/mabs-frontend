/** Revalida la sesión cuando la pestaña recupera el foco o vuelve a verse (§ Componentes sin lógica). */
import { useEffect } from 'react';
import { getAuthToken } from '@/app/services/sesionService';

/** @param revalidarSesion Consulta de perfil; ella misma limita la frecuencia. */
export function useRevalidacionAlVolver(revalidarSesion: () => Promise<void>): void {
    useEffect(() => {
        const revalidar = (): void => {
            if (document.visibilityState === 'visible' && getAuthToken()) void revalidarSesion();
        };
        window.addEventListener('focus', revalidar);
        document.addEventListener('visibilitychange', revalidar);
        return () => {
            window.removeEventListener('focus', revalidar);
            document.removeEventListener('visibilitychange', revalidar);
        };
    }, [revalidarSesion]);
}

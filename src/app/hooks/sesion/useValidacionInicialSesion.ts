/**
 * Validación inicial de la sesión y revalidación al cambiar de usuario, movidas tal cual desde AuthProvider
 * (§ Componentes sin lógica).
 */
import { useEffect, type Dispatch, type SetStateAction } from 'react';
import { conectarSocket, getSocket } from '@/app/socket';
import { getAuthToken } from '@/app/services/sesionService';
import { borrarUsuarioSesion } from '@/app/services/sesion/usuarioSesionStorage';
import type { User } from '@/types/common';

type Estado = {
    loading: boolean;
    token: string | null;
    user: User | null;
    setToken: Dispatch<SetStateAction<string | null>>;
    setLoading: Dispatch<SetStateAction<boolean>>;
    refreshUserProfile: () => Promise<void>;
};

export function useValidacionInicialSesion({ loading, token, user, setToken, setLoading, refreshUserProfile }: Estado): void {
    // La cookie se valida antes de mostrar la identidad guardada.
    useEffect(() => {
        if (!getAuthToken()) {
            borrarUsuarioSesion();
            setToken(null);
            setLoading(false);
            return;
        }
        void refreshUserProfile().finally(() => {
            if (getAuthToken() && !getSocket()) conectarSocket();
            setLoading(false);
        });
    }, [refreshUserProfile, setToken, setLoading]);

    useEffect(() => {
        if (loading || !token || !user) return;
        void refreshUserProfile();
        // eslint-disable-next-line react-hooks/exhaustive-deps -- Solo se revalida al cambiar la identidad del usuario (ids), no ante cada actualización de su objeto.
    }, [loading, token, user?._id, user?.id, user?.iud, refreshUserProfile]);
}

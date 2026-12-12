/**
 * Consulta y mezcla del perfil de la sesión, movida tal cual desde AuthProvider (§ Componentes sin lógica).
 * Un 401 cierra la sesión local; cualquier otro fallo no invalida el JWT.
 */
import { useCallback, useRef, type Dispatch, type MutableRefObject, type SetStateAction } from 'react';
import * as authService from '@/app/services/authService';
import { desconectadoUsu } from '@/app/socket';
import { clearSessionCaches } from '@/app/services/routeService';
import { clearHybridSpaPath } from '@/app/services/api';
import { getAuthToken, limpiarSesion } from '@/app/services/sesionService';
import { notifyAuthChanged } from '@/app/services/sesion/eventosSesion';
import { mergeClientProfileIntoUser, type SessionClientProfile } from '@/app/services/sesion/perfilClienteSesion';
import {
    borrarUsuarioSesion,
    guardarUsuarioSesion,
    leerUsuarioGuardadoCrudo,
    registrarCambioHerencia,
} from '@/app/services/sesion/usuarioSesionStorage';
import type { User } from '@/types/common';

/** Mínimo entre revalidaciones automáticas de la sesión (foco, visibilidad, cambio de usuario). */
const PERFIL_REVALIDACION_MIN_MS = 60_000;

type Destino = {
    /** Se incrementa en cada cambio de sesión para descartar respuestas atrasadas. */
    sessionEpoch: MutableRefObject<number>;
    setToken: Dispatch<SetStateAction<string | null>>;
    setUser: Dispatch<SetStateAction<User | null>>;
};

/**
 * Invalida las respuestas en vuelo de la sesión anterior. El contador lo crea y es dueño de él el proveedor de
 * autenticación (se recibe como argumento), por eso se incrementa aquí y no dentro del cuerpo del hook.
 * @param epoca Referencia compartida con el proveedor.
 */
function avanzarEpocaSesion(epoca: MutableRefObject<number>): void {
    epoca.current += 1;
}

export function usePerfilSesion({ sessionEpoch, setToken, setUser }: Destino) {
    const syncClientProfile = useCallback((profile: SessionClientProfile | null | undefined): void => {
        if (!profile) return;
        setUser((currentUser) => {
            if (!currentUser) return currentUser;
            const nextUser = mergeClientProfileIntoUser(currentUser, profile);
            guardarUsuarioSesion(nextUser);
            return nextUser;
        });
    }, [setUser]);

    const perfilInflight = useRef<Promise<void> | null>(null);
    const perfilUltimaConsulta = useRef(0);

    const consultarPerfilUsuario = useCallback(async (): Promise<void> => {
        if (!String(getAuthToken() || '').trim()) return;
        const epoch = sessionEpoch.current;
        try {
            const response = await authService.getCurrentSession();
            if (epoch !== sessionEpoch.current) return;
            if (response.usuario) {
                const usuario = { ...response.usuario, role: response.usuario.rol };
                const anterior = leerUsuarioGuardadoCrudo();
                if (anterior !== JSON.stringify(usuario)) clearSessionCaches();
                guardarUsuarioSesion(usuario);
                setUser(usuario);
            }
            if (response?.ok && response.perfil) {
                syncClientProfile(response.perfil as SessionClientProfile);
            }
            // Estado del check "usuario principal (padre)" de esta sesión (viene del servidor, no del login).
            const sesion = (response as { sesion?: { usuarioPrincipalRol?: boolean; hayPrincipalEnMiRol?: boolean; herenciaTenantCancelada?: boolean } } | null)?.sesion;
            if (sesion) {
                // Si la herencia del tenant se canceló (o se restituyó) desde la última vez, el menú y las rutas ya
                // cargados quedan desactualizados: se guarda el nuevo estado y se recarga una sola vez.
                const cancelada = sesion.herenciaTenantCancelada === true;
                if (registrarCambioHerencia(cancelada)) {
                    window.location.reload();
                    return;
                }
                setUser((actual) => {
                    if (!actual) return actual;
                    const siguiente = {
                        ...actual,
                        usuarioPrincipalRol: sesion.usuarioPrincipalRol === true,
                        hayPrincipalEnMiRol: sesion.hayPrincipalEnMiRol === true,
                        herenciaTenantCancelada: cancelada,
                    };
                    guardarUsuarioSesion(siguiente);
                    return siguiente;
                });
            }
        } catch (errorSesion) {
            if (epoch !== sessionEpoch.current) return;
            const status = (errorSesion as { status?: number })?.status;
            if (status === 401 || (errorSesion instanceof Error && errorSesion.message.startsWith('[401]'))) {
                avanzarEpocaSesion(sessionEpoch);
                limpiarSesion();
                borrarUsuarioSesion();
                clearSessionCaches();
                clearHybridSpaPath();
                desconectadoUsu();
                setToken(null);
                setUser(null);
                notifyAuthChanged('LOGOUT');
            }
            // El perfil complementa la sesión; una falla de consulta no invalida el JWT.
        }
    }, [syncClientProfile, sessionEpoch, setToken, setUser]);

    // Una sola consulta a la vez y, salvo `forzar`, no más de una cada 60 s (foco/visibilidad no deben saturar).
    const refreshUserProfile = useCallback((forzar = false): Promise<void> => {
        if (perfilInflight.current) return perfilInflight.current;
        if (!forzar && Date.now() - perfilUltimaConsulta.current < PERFIL_REVALIDACION_MIN_MS) return Promise.resolve();
        perfilUltimaConsulta.current = Date.now();
        const promesa = consultarPerfilUsuario().finally(() => { perfilInflight.current = null; });
        perfilInflight.current = promesa;
        return promesa;
    }, [consultarPerfilUsuario]);

    return { syncClientProfile, refreshUserProfile, perfilUltimaConsulta };
}

/**
 * Persistencia del usuario de la sesión en el navegador, sacada de AuthProvider (§ Componentes sin lógica).
 * El token NO se maneja aquí: lo hace `sesionService`.
 */
import { getAuthToken } from '@/app/services/sesionService';
import type { User } from '@/types/common';

const CLAVE_USUARIO = 'user';
const CLAVE_RECARGA_HERENCIA = 'mabs_recarga_herencia';

/** JSON del usuario tal como está guardado (o `null`). */
export const leerUsuarioGuardadoCrudo = (): string | null => localStorage.getItem(CLAVE_USUARIO);

export const guardarUsuarioSesion = (usuario: unknown): void => {
    localStorage.setItem(CLAVE_USUARIO, JSON.stringify(usuario));
};

export const borrarUsuarioSesion = (): void => {
    localStorage.removeItem(CLAVE_USUARIO);
};

/** Token y usuario guardados. Si el JSON del usuario está dañado se borra y se devuelve sin usuario. */
export const leerSesionGuardada = (): { nextToken: string | null; nextUser: User | null } => {
    const nextToken = String(getAuthToken() || '').trim() || null;
    const rawUser = leerUsuarioGuardadoCrudo();
    let nextUser: User | null = null;

    if (nextToken && rawUser) {
        try {
            nextUser = JSON.parse(rawUser) as User;
        } catch {
            borrarUsuarioSesion();
        }
    }
    return { nextToken, nextUser };
};

/**
 * Registra si la herencia del tenant está cancelada y dice si hay que recargar la página (menú y rutas ya
 * cargados quedan desactualizados). Solo devuelve `true` la primera vez de cada cambio de estado.
 */
export const registrarCambioHerencia = (cancelada: boolean): boolean => {
    const guardada = (() => {
        try { return JSON.parse(leerUsuarioGuardadoCrudo() || 'null')?.herenciaTenantCancelada === true; } catch { return false; }
    })();
    if (guardada === cancelada) return false;
    try {
        const actualStorage = JSON.parse(leerUsuarioGuardadoCrudo() || 'null');
        if (actualStorage) {
            guardarUsuarioSesion({ ...actualStorage, herenciaTenantCancelada: cancelada });
        }
    } catch { /* sin storage no hay nada que sincronizar */ }
    // Candado: una sola recarga por cambio de estado, aunque el storage no se pueda escribir.
    let yaRecargado = true;
    try {
        yaRecargado = sessionStorage.getItem(CLAVE_RECARGA_HERENCIA) === String(cancelada);
        if (!yaRecargado) sessionStorage.setItem(CLAVE_RECARGA_HERENCIA, String(cancelada));
    } catch { /* sin sessionStorage no se recarga para evitar un ciclo */ }
    return !yaRecargado;
};

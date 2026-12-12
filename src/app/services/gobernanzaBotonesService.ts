import { apiFetch } from './api';
import { leerProp } from '@/app/services/comun/objetoAbierto';

// ─── Catálogo de botones gobernados por ruta ──────────────────────────────────

/** Fila del catálogo de botones gobernados: botón, ruta y alcance (roles, tenants y usuarios) donde aplica. */
export interface BotonGobernanzaFila {
    rutaId?: string;
    buttonId: string;
    rolIds?: string[];
    rolGlobalIds?: string[];
    tenantSuperAdminIds?: string[];
    tenantGlobalIds?: string[];
    usuarioIds?: string[];
}

/** Opción de rol (id + etiqueta) para parametrizar un botón. */
export interface OpcionRolGobernanza {
    id: string;
    label: string;
}

/** Roles y roles globales disponibles para parametrizar un botón. */
export interface OpcionesRolesBotones {
    roles: OpcionRolGobernanza[];
    rolesGlobales: OpcionRolGobernanza[];
}

/** Filas del catálogo de botones que pertenecen a la ruta indicada. */
export const obtenerBotonesGobernanzaPorRuta = async (rutaId: unknown): Promise<BotonGobernanzaFila[]> => {
    const response: unknown = await apiFetch('/api/config/global/gobernanza/botones/catalogo');
    return ((leerProp(response, 'botones') || []) as BotonGobernanzaFila[]).filter((row: { rutaId?: string }) => String(row.rutaId) === String(rutaId));
};

/** Roles y roles globales que pueden parametrizarse sobre un botón. */
export const obtenerOpcionesRolesBotones = async (): Promise<OpcionesRolesBotones> => {
    const response: unknown = await apiFetch('/api/config/global/gobernanza/botones/roles');
    return leerProp(response, 'data') as OpcionesRolesBotones;
};

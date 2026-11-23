import { apiFetch } from './api';
import { encodePublicIdForPath } from '@/app/utils/entityPublicId';

// ─── Roles globales de Tenant Global (TG) y acciones por rol ──────────────────
// Centraliza las llamadas HTTP de los modales de roles; los componentes solo manejan UI.

/** Colección de roles a la que pertenece el rol cuyas acciones se editan. */
export type TipoRolAcciones = 'roles' | 'rolesCorporativos' | 'rolesGlobales';

/** Acción del catálogo (verbo HTTP + etiqueta) que puede asignarse a un rol. */
export interface AccionRolCatalogo {
    iud?: string;
    _id?: string;
    method: string;
    etiquetas?: string;
}

/** Catálogo de acciones disponibles y los identificadores de las acciones ya asignadas al rol. */
export interface AccionesRolResponse {
    catalogo: AccionRolCatalogo[];
    acciones: string[];
}

/** Datos para el modal de roles TG: roles globales existentes y TenantSuperAdmin elegibles como padre. */
export interface RolesTgCargaResponse {
    rolesGlobales: unknown[];
    tenantSuperAdmins: unknown[];
}

const RUTA_ROLES_GLOBALES = '/api/seguridad/roles-globales';

/** Carga en paralelo el catálogo de roles globales y los TenantSuperAdmin que pueden ser padre. */
export const cargarRolesTg = async (): Promise<RolesTgCargaResponse> => {
    const [res, padresSa]: any[] = await Promise.all([
        apiFetch(RUTA_ROLES_GLOBALES, { method: 'GET' }),
        apiFetch(`${RUTA_ROLES_GLOBALES}/padres-sa`, { method: 'GET' }),
    ]);
    return {
        rolesGlobales: Array.isArray(res?.rolesGlobales) ? res.rolesGlobales : [],
        tenantSuperAdmins: Array.isArray(padresSa?.tenantSuperAdmins) ? padresSa.tenantSuperAdmins : [],
    };
};

/** Crea (sin id) o actualiza (con id) un rol global TG. */
export const guardarRolTg = async (id: string | null | undefined, body: Record<string, unknown>): Promise<void> => {
    await apiFetch(
        id ? `${RUTA_ROLES_GLOBALES}/${encodePublicIdForPath(id)}` : RUTA_ROLES_GLOBALES,
        { method: id ? 'PUT' : 'POST', body },
    );
};

/**
 * Elimina un rol global de alcance Tenant Global (TG) del catálogo.
 *
 * @param id - Identificador público del rol TG a eliminar.
 *
 * @returns Promesa que se resuelve al confirmarse la eliminación; rechaza con el error del servidor.
 */
export const eliminarRolTg = async (id: string): Promise<void> => {
    await apiFetch(`${RUTA_ROLES_GLOBALES}/${encodePublicIdForPath(id)}`, { method: 'DELETE' });
};

const rutaAccionesRol = (tipo: TipoRolAcciones, rolId: string): string =>
    `/api/seguridad/roles/${tipo}/${encodePublicIdForPath(rolId)}/acciones`;

/** Catálogo de acciones disponibles y las acciones asignadas al rol. */
export const obtenerAccionesRol = async (tipo: TipoRolAcciones, rolId: string): Promise<AccionesRolResponse> => {
    const res: any = await apiFetch(rutaAccionesRol(tipo, rolId), { method: 'GET' });
    return { catalogo: res.data.catalogo, acciones: res.data.acciones };
};

/**
 * Reemplaza las acciones permitidas de un rol (el servidor valida alcance y techo del tenant).
 *
 * @param tipo - Colección del rol: `roles`, `rolesCorporativos` o `rolesGlobales`.
 * @param rolId - Identificador público del rol.
 * @param acciones - Identificadores de las acciones que quedarán asignadas.
 *
 * @returns Promesa que se resuelve al guardarse; rechaza con el error del servidor.
 */
export const guardarAccionesRol = async (
    tipo: TipoRolAcciones,
    rolId: string,
    acciones: string[],
): Promise<void> => {
    await apiFetch(rutaAccionesRol(tipo, rolId), { method: 'PUT', body: { acciones } });
};

// ─── Roles corporativos de tenant ─────────────────────────────────────────────

const RUTA_ROLES_CORPORATIVOS = '/api/config/permisos/corporativo';

/** Lista cruda de roles corporativos del tenant (el componente decide cómo deduplicar/mapear). */
export const listarRolesCorporativos = async (): Promise<any[]> => {
    const res: any = await apiFetch(`${RUTA_ROLES_CORPORATIVOS}/listar/roles/tenant/corporativo`, { method: 'GET' });
    return Array.isArray(res?.data) ? res.data : [];
};

/** Respuesta cruda del registro de tenants globales (el componente la mapea a opciones). */
export const obtenerTenantsGlobalesRegistro = async (): Promise<any> =>
    apiFetch('/api/registro/tenants/global/registro', { method: 'GET' });

/**
 * Crea un rol corporativo en el tenant del usuario autenticado.
 *
 * @param body - Datos del rol: `rol` (nombre en mayúsculas) y, opcionalmente, `tenantGlobalId` al que se asocia.
 *
 * @returns Promesa que se resuelve al crearse el rol.
 */
export const crearRolCorporativo = async (body: Record<string, string>): Promise<void> => {
    await apiFetch(`${RUTA_ROLES_CORPORATIVOS}/guardar/roles/tenant/corporativo`, { method: 'POST', body });
};

/**
 * Cambia el nombre de un rol corporativo existente.
 *
 * @param id - Identificador público del rol corporativo.
 * @param rol - Nuevo nombre del rol.
 *
 * @returns Promesa que se resuelve al guardarse el cambio.
 */
export const renombrarRolCorporativo = async (id: unknown, rol: string): Promise<void> => {
    await apiFetch(
        `${RUTA_ROLES_CORPORATIVOS}/modificar/roles/tenant/corporativo/${encodePublicIdForPath(id)}`,
        { method: 'PUT', body: { rol } },
    );
};

/**
 * Desactiva (baja lógica) un rol corporativo; no lo elimina del catálogo.
 *
 * @param id - Identificador público del rol corporativo.
 *
 * @returns Promesa que se resuelve al desactivarse.
 */
export const desactivarRolCorporativo = async (id: unknown): Promise<void> => {
    await apiFetch(
        `${RUTA_ROLES_CORPORATIVOS}/desactivar/roles/tenant/corporativo/${encodePublicIdForPath(id)}`,
        { method: 'DELETE' },
    );
};

// ─── Roles admin (globales) ───────────────────────────────────────────────────

const RUTA_ROLES_ADMIN = '/api/seguridad/roles/admin';
const TIMEOUT_ROLES_ADMIN_MS = 120_000;

/** Ejecuta una llamada con tope de espera (la creación de DIOS inicializa catálogos y tarda). */
const conTimeout = async <T>(promesa: Promise<T>, timeoutMs = TIMEOUT_ROLES_ADMIN_MS): Promise<T> => {
    let timeoutId: ReturnType<typeof setTimeout> | undefined;
    const espera = new Promise<never>((_, reject) => {
        timeoutId = setTimeout(
            () => reject(new Error('Tiempo de espera agotado. Verifica que server-mabs esté en marcha y MongoDB responda.')),
            timeoutMs,
        );
    });
    try {
        return await Promise.race([promesa, espera]);
    } finally {
        if (timeoutId) clearTimeout(timeoutId);
    }
};

/** Roles admin con timeout de 120 s. Devuelve la lista (vacía si la respuesta no trae `roles`). */
export const listarRolesAdminConTimeout = async (): Promise<any[]> => {
    const res: any = await conTimeout(apiFetch(RUTA_ROLES_ADMIN, { method: 'GET' }));
    return Array.isArray(res?.roles) ? res.roles : [];
};

/** Roles admin sin timeout propio (usado por los selectores de los modales de edición). */
export const listarRolesAdmin = async (): Promise<any[]> => {
    const res: any = await apiFetch(RUTA_ROLES_ADMIN, { method: 'GET' });
    return Array.isArray(res?.roles) ? res.roles : [];
};

/**
 * Crea un rol admin/global. Si es `DIOS` el servidor inicializa catálogos y tenant SA-0001, por eso la llamada tiene un tope de espera de 120 s.
 *
 * @param rol - Nombre del rol en mayúsculas.
 *
 * @returns Promesa que se resuelve al crearse; rechaza con "Tiempo de espera agotado" si supera el tope.
 */
export const crearRolAdmin = async (rol: string): Promise<void> => {
    await conTimeout(apiFetch(RUTA_ROLES_ADMIN, { method: 'POST', body: { rol } }));
};

/**
 * Cambia el nombre de un rol admin/global.
 *
 * @param id - Identificador público del rol (o el objeto del rol; se normaliza).
 * @param rol - Nuevo nombre del rol.
 *
 * @returns Promesa que se resuelve al guardarse.
 */
export const renombrarRolAdmin = async (id: unknown, rol: string): Promise<void> => {
    await apiFetch(`${RUTA_ROLES_ADMIN}/${encodePublicIdForPath(id)}`, { method: 'PUT', body: { rol } });
};

/**
 * Reactiva un rol admin/global que estaba desactivado (`estado: true`).
 *
 * @param id - Identificador público del rol (o el objeto del rol).
 *
 * @returns Promesa que se resuelve al reactivarse.
 */
export const reactivarRolAdmin = async (id: unknown): Promise<void> => {
    await apiFetch(`${RUTA_ROLES_ADMIN}/${encodePublicIdForPath(id)}`, { method: 'PUT', body: { estado: true } });
};

/**
 * Desactiva un rol admin/global (baja lógica).
 *
 * @param id - Identificador público del rol (o el objeto del rol).
 *
 * @returns Promesa que se resuelve al desactivarse.
 */
export const desactivarRolAdmin = async (id: unknown): Promise<void> => {
    await apiFetch(`${RUTA_ROLES_ADMIN}/${encodePublicIdForPath(id)}`, { method: 'DELETE' });
};

/**
 * Elimina definitivamente un rol admin/global; solo lo permite el servidor al SUPER_ADMIN.
 *
 * @param id - Identificador público del rol (o el objeto del rol).
 *
 * @returns Promesa que se resuelve al eliminarse; rechaza si el servidor lo prohíbe.
 */
export const eliminarRolAdminDefinitivo = async (id: unknown): Promise<void> => {
    await apiFetch(`${RUTA_ROLES_ADMIN}/eliminar/${encodePublicIdForPath(id)}`, { method: 'DELETE' });
};

/** Roles globales de alcance TENANT_GLOBAL activos (selector del modal de edición de usuario). */
export const listarRolesGlobalesTenantGlobalActivos = async (): Promise<unknown[]> => {
    const res: any = await apiFetch(`${RUTA_ROLES_GLOBALES}?tipoAlcance=TENANT_GLOBAL&incluirInactivos=false`, { method: 'GET' });
    return Array.isArray(res?.rolesGlobales) ? res.rolesGlobales : [];
};

/** Corporativos disponibles para asociar el rol dentro del alcance autorizado. */
export const listarCorporativosParaRol = async (): Promise<any[]> => {
    const res: any = await apiFetch(RUTA_ROLES_CORPORATIVOS + '/roles/corporativos-disponibles', { method: 'GET' });
    return Array.isArray(res?.data) ? res.data : [];
};

export const actualizarRelacionRolCorporativo = async (id: unknown, rol: string, tenantCorporativoId: string): Promise<void> => {
    await apiFetch(RUTA_ROLES_CORPORATIVOS + '/modificar/roles/tenant/corporativo/' + encodePublicIdForPath(id),
        { method: 'PUT', body: { rol, tenantCorporativoId } });
};

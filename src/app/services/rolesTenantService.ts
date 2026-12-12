import { apiFetch } from './api';
import { leerProp } from '@/app/services/comun/objetoAbierto';
import { encodePublicIdForPath } from '@/app/utils/entityPublicId';

// ─── Roles globales de Tenant Global (TG) y acciones por rol ──────────────────
// Centraliza las llamadas HTTP de los modales de roles; los componentes solo manejan UI.

/** Rol corporativo tal como lo devuelve el listado del tenant (campos opcionales: la API es laxa). */
export interface RolCorporativoRegistro {
    _id?: string;
    iud?: string;
    rol: string;
    tenantCorporativo?: string | { _id?: string; iud?: string } | null;
    [campo: string]: unknown;
}

/** Rol administrativo (opción de selector) del listado de roles. */
export interface RolAdminRegistro {
    _id?: string;
    iud?: string;
    nombreRol: string;
    estado: boolean;
    [campo: string]: unknown;
}

/** Corporativo disponible para asociar un rol (razón social anidada en `coporativo`, nombre histórico del campo). */
export interface CorporativoDisponibleRegistro {
    _id?: string;
    iud?: string;
    codigoJerarquia?: string;
    coporativo?: { razon_social?: string; titulo?: string } | null;
    [campo: string]: unknown;
}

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
    const [res, padresSa]: unknown[] = await Promise.all([
        apiFetch(RUTA_ROLES_GLOBALES, { method: 'GET' }),
        apiFetch(`${RUTA_ROLES_GLOBALES}/padres-sa`, { method: 'GET' }),
    ]);
    const rolesGlobales = leerProp(res, 'rolesGlobales');
    const tenantSuperAdmins = leerProp(padresSa, 'tenantSuperAdmins');
    return {
        rolesGlobales: Array.isArray(rolesGlobales) ? rolesGlobales : [],
        tenantSuperAdmins: Array.isArray(tenantSuperAdmins) ? tenantSuperAdmins : [],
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
    const res: { data: AccionesRolResponse } = await apiFetch(rutaAccionesRol(tipo, rolId), { method: 'GET' });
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
export const listarRolesCorporativos = async (): Promise<RolCorporativoRegistro[]> => {
    const res: unknown = await apiFetch(`${RUTA_ROLES_CORPORATIVOS}/listar/roles/tenant/corporativo`, { method: 'GET' });
    const filas = leerProp(res, 'data');
    return Array.isArray(filas) ? (filas as RolCorporativoRegistro[]) : [];
};

/** Respuesta cruda del registro de tenants globales (el componente la mapea a opciones). */
export const obtenerTenantsGlobalesRegistro = async (): Promise<unknown> =>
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
export const listarRolesAdminConTimeout = async (): Promise<RolAdminRegistro[]> => {
    const res: unknown = await conTimeout(apiFetch(RUTA_ROLES_ADMIN, { method: 'GET' }));
    const roles = leerProp(res, 'roles');
    return Array.isArray(roles) ? roles : [];
};

/** Roles admin sin timeout propio (usado por los selectores de los modales de edición). */
export const listarRolesAdmin = async (): Promise<RolAdminRegistro[]> => {
    const res: unknown = await apiFetch(RUTA_ROLES_ADMIN, { method: 'GET' });
    const roles = leerProp(res, 'roles');
    return Array.isArray(roles) ? roles : [];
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
    const res: unknown = await apiFetch(`${RUTA_ROLES_GLOBALES}?tipoAlcance=TENANT_GLOBAL&incluirInactivos=false`, { method: 'GET' });
    const rolesGlobales = leerProp(res, 'rolesGlobales');
    return Array.isArray(rolesGlobales) ? rolesGlobales : [];
};

/** Corporativos disponibles para asociar el rol dentro del alcance autorizado. */
export const listarCorporativosParaRol = async (): Promise<CorporativoDisponibleRegistro[]> => {
    const res: unknown = await apiFetch(RUTA_ROLES_CORPORATIVOS + '/roles/corporativos-disponibles', { method: 'GET' });
    const filas = leerProp(res, 'data');
    return Array.isArray(filas) ? filas : [];
};

export const actualizarRelacionRolCorporativo = async (id: unknown, rol: string, tenantCorporativoId: string): Promise<void> => {
    await apiFetch(RUTA_ROLES_CORPORATIVOS + '/modificar/roles/tenant/corporativo/' + encodePublicIdForPath(id),
        { method: 'PUT', body: { rol, tenantCorporativoId } });
};

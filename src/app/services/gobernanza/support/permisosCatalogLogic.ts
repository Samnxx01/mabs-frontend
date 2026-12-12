/**
 * Catálogo de vistas y acciones asignables según el endpoint de gobernanza.
 * Cada familia de endpoint tiene su propio módulo en `./permisosCatalog/`; añadir una no modifica las otras.
 */
import { catalogoActualizarReglas } from './permisosCatalog/catalogoActualizarReglas';
import { catalogoCrearReglas } from './permisosCatalog/catalogoCrearReglas';
import { catalogoPermAdmin } from './permisosCatalog/catalogoPermAdmin';
import { catalogoPermUsuario } from './permisosCatalog/catalogoPermUsuario';
import { crearIndiceVistas } from './permisosCatalog/indiceVistas';
import type { CatalogoPermisos, PermisosCatalogDeps } from './permisosCatalog/tiposPermisosCatalog';

export type { PermisosCatalogDeps } from './permisosCatalog/tiposPermisosCatalog';

/**
 * @param deps estado vigente del hook de gobernanza
 * @param endpointId operación para la que se arma el catálogo
 * @param ruleIdOverride regla a usar en lugar de la elegida en el formulario (actualizar reglas)
 * @param deltaOverride delta recién consultado, antes de que llegue al estado
 */
export function computePermisosCatalog(deps: PermisosCatalogDeps, endpointId: string, ruleIdOverride?: string, deltaOverride?: unknown): CatalogoPermisos {
    const indice = crearIndiceVistas(deps.vistas, deps.rutasJerarquia, deps.diosRecursosJerarquiaFlat);
    if (endpointId === 'perm-usuario-tenant-global') {
        return catalogoPermUsuario(deps, indice, endpointId);
    }
    if (endpointId === 'perm-admin-tenant-global' || deps.PERM_ADMIN_TENANT_GLOBAL_ACTUALIZAR_IDS.has(endpointId)) {
        return catalogoPermAdmin(deps, indice, endpointId);
    }
    if (endpointId === 'tenant-actualizar-global-reglas') {
        return catalogoActualizarReglas(deps, indice, endpointId, ruleIdOverride, deltaOverride);
    }
    if (endpointId === 'tenant-crear-global-reglas') {
        return catalogoCrearReglas(deps, indice, endpointId);
    }
    return { vistasCatalogo: deps.vistas, accionesCatalogo: deps.acciones };
}

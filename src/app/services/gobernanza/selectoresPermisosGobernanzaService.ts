/** @module Seleccion de permisos, usuarios y tenants. */
import { crearSelectoresActorPermisos } from './selectoresPermisos/selectoresActorPermisos';
import { crearSelectoresCatalogoPermisos } from './selectoresPermisos/selectoresCatalogoPermisos';
import { crearSelectoresOpcionesHerencia } from './selectoresPermisos/selectoresOpcionesHerencia';
import { crearSelectoresTechoRegla } from './selectoresPermisos/selectoresTechoRegla';
import { crearSelectoresTenantGlobal } from './selectoresPermisos/selectoresTenantGlobal';
import { crearSelectoresUsuariosJerarquia } from './selectoresPermisos/selectoresUsuariosJerarquia';
import type { ContextoSelectoresPermisos } from './selectoresPermisos/contextoSelectoresPermisos';

/**
 * Compone los selectores de permisos por responsabilidad. No lee el contexto al construirse.
 * @param getContext estado vigente del hook, consultado en cada llamada
 */
export function crearSelectoresPermisosGobernanza(getContext: () => ContextoSelectoresPermisos) {
    const actor = crearSelectoresActorPermisos(getContext);
    const usuarios = crearSelectoresUsuariosJerarquia(getContext);
    const techo = crearSelectoresTechoRegla(getContext, actor);
    const herencias = crearSelectoresOpcionesHerencia(getContext, actor);
    const tenantGlobal = crearSelectoresTenantGlobal(getContext);
    const catalogo = crearSelectoresCatalogoPermisos(getContext, { ...actor, ...techo });
    return { ...actor, ...usuarios, ...techo, ...herencias, ...tenantGlobal, ...catalogo };
}

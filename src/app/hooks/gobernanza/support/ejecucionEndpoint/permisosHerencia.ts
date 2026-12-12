/** Herencias de permisos hacia tenant global: ruta, vistas concretas, permisos y filtros de listado. */
import { gobernanzaEntityId, gobernanzaEntityIdForPath } from '@/app/services/gobernanza/support/gobernanzaEntityId';
import { REGLA_SA_SYNTH_PREFIX, TENANT_SUPERADMIN_SCOPE_PREFIX, } from '@/app/services/gobernanza/support/parametrosGobernanzaConstants';
import { isTenantSuperAdminScopeOption, toMongoIdQueryParam } from '@/app/services/gobernanza/support/parametrosGobernanzaPureHelpers';
import { esDesactivarOEliminarHerencia } from '@/app/hooks/gobernanza/support/ejecucionEndpoint/endpointsEjecucion';
import type { EndpointSpec } from '@/app/types/gobernanza/support/parametrosGobernanzaTypes';
import type { PayloadEndpoint, RunEndpointDeps, SolicitudEndpoint } from '@/app/hooks/gobernanza/support/ejecucionEndpoint/tiposEjecucion';

/** Actualizar herencia: valida la herencia asociada y la coloca en la ruta. */
export function resolverHerenciaPorActualizar(endpoint: EndpointSpec, solicitud: SolicitudEndpoint, deps: Pick<RunEndpointDeps, 'getFieldValue' | 'herenciaAsociadaOptionsByEndpoint' | 'setFieldValue'>): void {
    const { getFieldValue, herenciaAsociadaOptionsByEndpoint, setFieldValue } = deps;
    const { body } = solicitud;
    const herenciaId = getFieldValue(endpoint.id, 'herenciaAsociada').trim();
    if (!herenciaId)
        throw new Error('Completa: Herencia asociada');
    if (herenciaId.startsWith(REGLA_SA_SYNTH_PREFIX)) {
        throw new Error('Esta opción es solo vista previa desde el catálogo de reglas. Crea o sincroniza una herencia persistida antes de actualizar (las opciones [REGLA CAT] no tienen id en base de datos).');
    }
    const optsActualizar = herenciaAsociadaOptionsByEndpoint[endpoint.id] || [];
    if (optsActualizar.length > 0 && !optsActualizar.some((o) => o.id === herenciaId)) {
        setFieldValue(endpoint.id, 'herenciaAsociada', '');
        throw new Error('La herencia seleccionada ya no está disponible. Selecciona otra.');
    }
    const herenciaPathId = gobernanzaEntityIdForPath(herenciaId);
    solicitud.resolvedPath = solicitud.resolvedPath.replace(':id', herenciaPathId).replace('{id}', herenciaPathId);
    delete body.herenciaAsociada;
}

/** Desactivar o eliminar herencia: exige tenant global y herencia, y refleja el id en el formulario. */
export function resolverHerenciaPorDesactivar(endpoint: EndpointSpec, solicitud: SolicitudEndpoint, deps: Pick<RunEndpointDeps, 'getFieldValue' | 'setFieldValue'>): void {
    const { getFieldValue, setFieldValue } = deps;
    const tenantGlobalSel = getFieldValue(endpoint.id, 'tenantGlobal').trim();
    const herenciaId = getFieldValue(endpoint.id, 'herenciaAsociada').trim() || getFieldValue(endpoint.id, 'id').trim();
    if (!tenantGlobalSel)
        throw new Error('Selecciona tenant global');
    if (!herenciaId)
        throw new Error('Selecciona herencia asociada');
    const herenciaPathId = gobernanzaEntityIdForPath(herenciaId);
    solicitud.resolvedPath = solicitud.resolvedPath.replace(':id', herenciaPathId).replace('{id}', herenciaPathId);
    setFieldValue(endpoint.id, 'id', gobernanzaEntityId(herenciaId));
}

/**
 * Con vistas concretas marcadas, DELETE /:id o …/force pasa a PATCH /:id/vista con `vistaIds` (o `vistaId` legacy).
 * Devuelve el payload que se debe enviar.
 */
export function aplicarVistasConcretas(endpoint: EndpointSpec, solicitud: SolicitudEndpoint, payload: PayloadEndpoint, deps: Pick<RunEndpointDeps, 'getFieldValue' | 'vistasDesactivarSeleccion'>): PayloadEndpoint {
    if (!esDesactivarOEliminarHerencia(endpoint.id))
        return payload;
    const { getFieldValue, vistasDesactivarSeleccion } = deps;
    const { headers } = solicitud;
    const herenciaId = getFieldValue(endpoint.id, 'herenciaAsociada').trim() || getFieldValue(endpoint.id, 'id').trim();
    const desdeChecks = [...new Set((vistasDesactivarSeleccion[endpoint.id] ?? []).map((v) => String(v).trim()).filter(Boolean))];
    const legacySingle = getFieldValue(endpoint.id, 'vistaObjetivoId').trim();
    const vistaIds = desdeChecks.length ? desdeChecks : legacySingle ? [legacySingle] : [];
    if (vistaIds.length > 0 && herenciaId) {
        solicitud.resolvedPath = `/api/config/permisos/creacion/admin/tenant/global/${gobernanzaEntityIdForPath(herenciaId)}/vista`;
        return {
            method: 'PATCH',
            headers,
            body: vistaIds.length === 1 ? { vistaId: vistaIds[0] } : { vistaIds },
        };
    }
    return payload;
}

/** Crear o actualizar la herencia: destino (tenant global o SA) y permisos desde el catálogo. */
export function aplicarPermisosAdmin(endpoint: EndpointSpec, solicitud: SolicitudEndpoint, deps: Pick<RunEndpointDeps, 'getPermisosCatalog' | 'getCatalogSelection'>): void {
    const { getPermisosCatalog, getCatalogSelection } = deps;
    const { body } = solicitud;
    const tgRaw = String(body.tenantGlobal || '').trim();
    const tg = isTenantSuperAdminScopeOption(tgRaw) ? '' : tgRaw;
    const tc = String(body.tenantCorporativo || '').trim();
    if (tc && !tg) {
        throw new Error('tenantGlobal es obligatorio cuando seleccionas tenantCorporativo');
    }
    if (endpoint.id === 'perm-admin-tenant-global' && isTenantSuperAdminScopeOption(tgRaw)) {
        const scopeSa = tgRaw.slice(TENANT_SUPERADMIN_SCOPE_PREFIX.length).trim();
        if (scopeSa)
            (body as Record<string, unknown>).tenantSuperAdmin = scopeSa;
    }
    if (tg) {
        body.tenantGlobal = tg;
        delete (body as Record<string, unknown>).tenantSuperAdmin;
    }
    else
        delete body.tenantGlobal;
    const { vistasCatalogo, accionesCatalogo } = getPermisosCatalog(endpoint.id);
    const selected = getCatalogSelection(endpoint.id);
    const vistasBase = selected.vistas.length ? selected.vistas : vistasCatalogo.map((v) => v.id);
    const accionesBase = selected.acciones.length ? selected.acciones : accionesCatalogo.map((a) => a.id);
    const permisosGenerados = vistasBase.map((vistaId) => ({
        vistaId,
        accionId: accionesBase
    })).filter((p) => p.vistaId && p.accionId.length > 0);
    body.permisos = permisosGenerados;
    delete body.heredaGlobal;
    if (endpoint.id === 'perm-admin-tenant-global' && !permisosGenerados.length) {
        throw new Error('Debes seleccionar al menos un permiso válido para el tenantGlobal');
    }
}

/** `perm-listar-herencias`: filtros de consulta según el alcance de la sesión y el formulario. */
export function aplicarFiltrosListarHerencias(endpoint: EndpointSpec, solicitud: SolicitudEndpoint, deps: Pick<RunEndpointDeps, 'getFieldValue' | 'tenantGlobalActor'>): void {
    const { getFieldValue, tenantGlobalActor } = deps;
    const esSuperAdmin = Boolean(String(tenantGlobalActor?.tenantSuperAdminId || '').trim());
    const esTenantGlobal = Boolean(String(tenantGlobalActor?.tenantGlobalId || '').trim()) && !esSuperAdmin;
    const esTenantCorporativo = Boolean(String(tenantGlobalActor?.tenantCorporativoId || '').trim()) && !esSuperAdmin;
    const qs = new URLSearchParams();
    if (esTenantGlobal) {
        qs.set('soloMios', 'true');
    }
    else if (esTenantCorporativo) {
        qs.set('soloMios', 'true');
    }
    else if (esSuperAdmin) {
        qs.set('soloMios', 'false');
    }
    const tenantGlobalRaw = getFieldValue(endpoint.id, 'tenantGlobal').trim();
    if (isTenantSuperAdminScopeOption(tenantGlobalRaw)) {
        const saPick = tenantGlobalRaw.slice(TENANT_SUPERADMIN_SCOPE_PREFIX.length).trim();
        if (saPick)
            qs.set('tenantSuperTenant', toMongoIdQueryParam(saPick));
    }
    else if (tenantGlobalRaw) {
        qs.set('tenantGlobal', tenantGlobalRaw);
    }
    const tenantCorporativoSel = getFieldValue(endpoint.id, 'tenantCorporativo').trim();
    if (tenantCorporativoSel)
        qs.set('tenantCorporativo', tenantCorporativoSel);
    if (qs.toString()) {
        solicitud.resolvedPath = `${solicitud.resolvedPath}${solicitud.resolvedPath.includes('?') ? '&' : '?'}${qs.toString()}`;
    }
}

/** `perm-admin-tenant-global-listar`: filtros por tenant global y corporativo. */
export function aplicarFiltrosListarHerenciasAdmin(endpoint: EndpointSpec, solicitud: SolicitudEndpoint, deps: Pick<RunEndpointDeps, 'getFieldValue'>): void {
    const { getFieldValue } = deps;
    const qs = new URLSearchParams();
    const tenantGlobalRaw = getFieldValue(endpoint.id, 'tenantGlobal').trim();
    const tenantGlobalSel = isTenantSuperAdminScopeOption(tenantGlobalRaw) ? '' : tenantGlobalRaw;
    const tenantCorporativoSel = getFieldValue(endpoint.id, 'tenantCorporativo').trim();
    if (tenantGlobalSel)
        qs.set('tenantGlobal', tenantGlobalSel);
    if (tenantCorporativoSel)
        qs.set('tenantCorporativo', tenantCorporativoSel);
    if (qs.toString()) {
        solicitud.resolvedPath = `${solicitud.resolvedPath}${solicitud.resolvedPath.includes('?') ? '&' : '?'}${qs.toString()}`;
    }
}

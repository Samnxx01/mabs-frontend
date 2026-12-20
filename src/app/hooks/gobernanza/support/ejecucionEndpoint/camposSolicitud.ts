/** Traduce los campos del formulario del endpoint a cuerpo, cabeceras y ruta. */
import { separarIdsDominios } from '@/app/services/gobernanza/formulario/dominiosRegla';
import { gobernanzaEntityId, gobernanzaEntityIdForPath } from '@/app/services/gobernanza/support/gobernanzaEntityId';
import { esNvl12ParametrosResueltosDesdeJwt, parseMaybeJson } from '@/app/services/gobernanza/support/parametrosGobernanzaPureHelpers';
import { esEndpointCreacionSaDocumento } from '@/app/services/gobernanza/support/tenantSuperAdminInsertEndpoints';
import type { EndpointSpec, RunEndpointOpts } from '@/app/types/gobernanza/support/parametrosGobernanzaTypes';
import type { RunEndpointDeps, SolicitudEndpoint } from '@/app/hooks/gobernanza/support/ejecucionEndpoint/tiposEjecucion';

type DepsCampos = Pick<RunEndpointDeps, 'getFieldValue' | 'getBulkAllMode' | 'getPermisosCatalog' | 'getPermisos' |
    'appendPoliticasRuntimeIdsToBody' | 'tenantGlobalSelects' | 'saJerarquiaConCorporativo' | 'actorEsTenantSuperAdmin' | 'tenantGlobalActor'>;

/**
 * Recorre los campos declarados por el endpoint y arma la solicitud base.
 * Lanza un error cuando falta un campo obligatorio.
 */
export function construirSolicitudDesdeCampos(endpoint: EndpointSpec, deps: DepsCampos, diosFormSourceId: string, opts?: RunEndpointOpts): SolicitudEndpoint {
    const { getFieldValue, getBulkAllMode, getPermisosCatalog, getPermisos, appendPoliticasRuntimeIdsToBody, tenantGlobalSelects, saJerarquiaConCorporativo, actorEsTenantSuperAdmin, tenantGlobalActor, } = deps;
    const body: Record<string, unknown> = {};
    const headers: Record<string, string> = {};
    let resolvedPath = endpoint.path;
    endpoint.fields.forEach((field) => {
        if ((endpoint.id === 'tenant-crear-dios-reglas' || endpoint.id === 'tenant-actualizar-dios-reglas') &&
            field.name === 'contexto') {
            const ctxEndpointId = endpoint.id === 'tenant-actualizar-dios-reglas' && opts?.diosSyncCompleta
                ? diosFormSourceId
                : endpoint.id;
            const selected = getFieldValue(ctxEndpointId, field.name).trim();
            if (selected)
                (body as Record<string, unknown>).contextoDefi = [selected];
            return;
        }
        if (field.type === 'permisos') {
            const isTenantReglasEndpoint = endpoint.id === 'tenant-crear-global-reglas' || endpoint.id === 'tenant-actualizar-global-reglas';
            if (isTenantReglasEndpoint && getBulkAllMode(endpoint.id)) {
                const { vistasCatalogo, accionesCatalogo } = getPermisosCatalog(endpoint.id);
                body[field.name] = vistasCatalogo.map((vista) => ({
                    vistaId: vista.id,
                    accionId: accionesCatalogo.map((a) => a.id),
                }));
            }
            else {
                body[field.name] = getPermisos(endpoint.id).filter((p) => p.vistaId && p.accionId.length);
            }
            return;
        }
        if (field.type === 'politicasRuntime') {
            appendPoliticasRuntimeIdsToBody(endpoint.id, body as Record<string, unknown>);
            return;
        }
        if (field.type === 'dominioDinamico') {
            return;
        }
        if (field.type === 'dominiosRegla') {
            // Sin selección no se envía: el backend conserva los dominios de la regla.
            const ids = separarIdsDominios(getFieldValue(diosFormSourceId, field.name));
            if (ids.length)
                body[field.name] = ids;
            return;
        }
        if ((endpoint.id === 'tenant-crear-dios-reglas' || endpoint.id === 'tenant-actualizar-dios-reglas') &&
            field.name === 'tenantSuperAdmin') {
            return;
        }
        if (field.name === 'contextoDefi') {
            const selected = getFieldValue(endpoint.id, field.name).trim();
            if (field.required && !selected)
                throw new Error(`Completa: ${field.label}`);
            body[field.name] = selected ? [selected] : [];
            return;
        }
        let raw = getFieldValue(endpoint.id, field.name);
        if (field.name === 'id' &&
            (endpoint.id === 'perm-admin-tenant-global-desactivar' ||
                endpoint.id === 'perm-admin-tenant-global-eliminar')) {
            raw = getFieldValue(endpoint.id, 'herenciaAsociada').trim() || raw;
        }
        const isOwnerTypeDisabledByCorporativo = field.name === 'ownerType' &&
            (endpoint.id === 'tenant-crear-global-usuario' ||
                esEndpointCreacionSaDocumento(endpoint.id) ||
                endpoint.id === 'tenant-actualizar-global' ||
                endpoint.id === 'tenant-global-actualizar-propio') &&
            !!getFieldValue(endpoint.id, 'coporativo').trim();
        const isAccionUsuarioMulti = field.name === 'accionesUsu' &&
            (endpoint.id === 'tenant-crear-global-usuario' ||
                esEndpointCreacionSaDocumento(endpoint.id) ||
                endpoint.id === 'tenant-actualizar-global' ||
                endpoint.id === 'tenant-global-actualizar-propio');
        const selectedNvlForJwt = getFieldValue(endpoint.id, 'nvlGeneracionTenant').trim();
        const parametrosResueltosJwt = esNvl12ParametrosResueltosDesdeJwt(endpoint.id, selectedNvlForJwt, tenantGlobalSelects.nvlGeneracionTenant || [], saJerarquiaConCorporativo, actorEsTenantSuperAdmin());
        const skipRequiredPorJwtNvl12 = parametrosResueltosJwt && (field.name === 'tipo_tenant' || field.name === 'coporativo');
        const value = isAccionUsuarioMulti
            ? raw.split(',').map((v) => v.trim()).filter(Boolean)
            : field.type === 'json'
                ? parseMaybeJson(raw)
                : raw.trim();
        if (!isOwnerTypeDisabledByCorporativo && !skipRequiredPorJwtNvl12 && field.required && (value === '' || (Array.isArray(value) && !value.length))) {
            throw new Error(`Completa: ${field.label}`);
        }
        if (skipRequiredPorJwtNvl12) {
            if (field.name === 'tipo_tenant') {
                const autoTipo = String(tenantGlobalActor?.tipoTenantAutoId || value || '').trim();
                if (autoTipo)
                    body[field.name] = autoTipo;
            }
            return;
        }
        if (field.pathParam) {
            if (value) {
                const pathSegment = field.type === 'id' ? gobernanzaEntityIdForPath(value) : encodeURIComponent(String(value));
                resolvedPath = resolvedPath
                    .replace(`:${field.name}`, pathSegment)
                    .replace(`{${field.name}}`, pathSegment);
            }
            return;
        }
        if (field.header) {
            if (value)
                headers[field.name] = String(value);
            return;
        }
        if (value !== '') {
            if (field.type === 'id') {
                if (Array.isArray(value)) {
                    body[field.name] = value.map((v) => gobernanzaEntityId(v)).filter(Boolean);
                }
                else {
                    body[field.name] = gobernanzaEntityId(value);
                }
            }
            else {
                body[field.name] = value;
            }
        }
    });
    return { body, headers, resolvedPath };
}

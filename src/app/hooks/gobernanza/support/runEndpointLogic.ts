/**
 * Ejecución de un endpoint de Gobernanza: orquesta los pasos de `ejecucionEndpoint/`.
 * El orden de los pasos importa: cada uno completa o sustituye la solicitud antes de enviarla.
 */
import { apiFetch } from '@/app/services/api';
import { normalizeGobernanzaRequestPayloadIds } from '@/app/services/gobernanza/support/parametrosGobernanzaPureHelpers';
import { TENANT_SUPERADMIN_INSERT_ENDPOINT_ID_SET, TENANT_SUPERADMIN_INSERT_OPTIONAL_AUTH_IDS, } from '@/app/services/gobernanza/support/tenantSuperAdminInsertEndpoints';
import { getAuthToken } from '@/app/services/sesionService';
import type { EndpointSpec, RunEndpointOpts } from '@/app/types/gobernanza/support/parametrosGobernanzaTypes';
import { construirSolicitudDesdeCampos } from '@/app/hooks/gobernanza/support/ejecucionEndpoint/camposSolicitud';
import { esDesactivarOEliminarHerencia, ocultaJsonDeResultado } from '@/app/hooks/gobernanza/support/ejecucionEndpoint/endpointsEjecucion';
import { aplicarPermisoUsuario } from '@/app/hooks/gobernanza/support/ejecucionEndpoint/permisoUsuario';
import { aplicarFiltrosListarHerencias, aplicarFiltrosListarHerenciasAdmin, aplicarPermisosAdmin, aplicarVistasConcretas, resolverHerenciaPorActualizar, resolverHerenciaPorDesactivar } from '@/app/hooks/gobernanza/support/ejecucionEndpoint/permisosHerencia';
import { aplicarEfectosPosteriores, presentarErrorEndpoint, presentarResultadoEndpoint } from '@/app/hooks/gobernanza/support/ejecucionEndpoint/presentacionResultado';
import { aplicarReglaDiosActualizar, aplicarReglaDiosCrear } from '@/app/hooks/gobernanza/support/ejecucionEndpoint/reglasDios';
import { aplicarContextoReglaNueva, aplicarPermisosReglasGlobales, aplicarReglaSeleccionada, derivarReglaDeUsuario } from '@/app/hooks/gobernanza/support/ejecucionEndpoint/reglasGlobales';
import type { PayloadEndpoint, RunEndpointDeps } from '@/app/hooks/gobernanza/support/ejecucionEndpoint/tiposEjecucion';
import { aplicarDatosUsuarioTenant, normalizarAltaSuperAdmin, usaDatosUsuarioTenant } from '@/app/hooks/gobernanza/support/ejecucionEndpoint/usuariosTenant';

export type { RunEndpointDeps } from '@/app/hooks/gobernanza/support/ejecucionEndpoint/tiposEjecucion';

/** Ejecuta un endpoint: valida, arma la solicitud, la envía y presenta el resultado o el error. */
export async function runEndpointLogic(endpoint: EndpointSpec, deps: RunEndpointDeps, opts?: RunEndpointOpts): Promise<void> {
    const { setRunning, setResult, setResultData, actualizarReglasGlobalesSoloLectura, PERM_ADMIN_TENANT_GLOBAL_ACTUALIZAR_IDS } = deps;
    try {
        if (endpoint.id === 'tenant-actualizar-global-reglas' && actualizarReglasGlobalesSoloLectura()) {
            throw new Error('Jerarquía con corporativo en tenantJerarquiaCounter: no puedes actualizar reglas desde este flujo.');
        }
        setRunning((prev) => ({ ...prev, [endpoint.id]: true }));
        if (!ocultaJsonDeResultado(endpoint.id)) {
            setResult((prev) => ({
                ...prev,
                [endpoint.id]: JSON.stringify({
                    ok: true,
                    status: 'running',
                    endpoint: endpoint.path,
                    method: endpoint.method,
                    startedAt: new Date().toISOString()
                }, null, 2)
            }));
        }
        else {
            setResult((prev) => ({ ...prev, [endpoint.id]: '' }));
        }
        const diosFormSourceId = endpoint.id === 'tenant-actualizar-dios-reglas' && opts?.diosSyncCompleta
            ? String(opts.diosFormSourceId || 'tenant-crear-dios-reglas').trim()
            : endpoint.id;
        const solicitud = construirSolicitudDesdeCampos(endpoint, deps, diosFormSourceId, opts);
        if (endpoint.id === 'tenant-crear-dios-reglas') {
            await aplicarReglaDiosCrear(endpoint, solicitud, deps);
        }
        if (endpoint.id === 'tenant-actualizar-dios-reglas') {
            aplicarReglaDiosActualizar(endpoint, solicitud, deps, diosFormSourceId, opts);
        }
        if (PERM_ADMIN_TENANT_GLOBAL_ACTUALIZAR_IDS.has(endpoint.id)) {
            resolverHerenciaPorActualizar(endpoint, solicitud, deps);
        }
        if (esDesactivarOEliminarHerencia(endpoint.id)) {
            resolverHerenciaPorDesactivar(endpoint, solicitud, deps);
        }
        let payload: PayloadEndpoint = { method: endpoint.method, headers: solicitud.headers };
        if (endpoint.method !== 'GET' && endpoint.method !== 'DELETE')
            payload.body = solicitud.body;
        payload = aplicarVistasConcretas(endpoint, solicitud, payload, deps);
        if (endpoint.id === 'perm-usuario-tenant-global') {
            aplicarPermisoUsuario(endpoint, solicitud, deps);
        }
        if (endpoint.id === 'perm-admin-tenant-global' || PERM_ADMIN_TENANT_GLOBAL_ACTUALIZAR_IDS.has(endpoint.id)) {
            aplicarPermisosAdmin(endpoint, solicitud, deps);
        }
        if (endpoint.id === 'tenant-crear-global-reglas' || endpoint.id === 'tenant-actualizar-global-reglas') {
            aplicarPermisosReglasGlobales(endpoint, solicitud, deps);
        }
        if (endpoint.id === 'tenant-actualizar-global-reglas') {
            aplicarReglaSeleccionada(endpoint, solicitud, deps);
        }
        if (usaDatosUsuarioTenant(endpoint.id)) {
            aplicarDatosUsuarioTenant(endpoint, solicitud, deps);
        }
        if (endpoint.id === 'perm-listar-herencias') {
            aplicarFiltrosListarHerencias(endpoint, solicitud, deps);
        }
        if (endpoint.id === 'perm-admin-tenant-global-listar') {
            aplicarFiltrosListarHerenciasAdmin(endpoint, solicitud, deps);
        }
        if (endpoint.id === 'tenant-crear-global-reglas') {
            aplicarContextoReglaNueva(solicitud);
        }
        if (TENANT_SUPERADMIN_INSERT_ENDPOINT_ID_SET.has(endpoint.id)) {
            normalizarAltaSuperAdmin(endpoint, solicitud);
        }
        if (endpoint.id === 'tenant-actualizar-global-reglas') {
            derivarReglaDeUsuario(endpoint, solicitud, payload, deps);
        }
        payload = normalizeGobernanzaRequestPayloadIds(payload);
        const { resolvedPath } = solicitud;
        if (!resolvedPath.startsWith('/api/') || /(?:^|\/)\:[\w]+|\{[^}]+\}/.test(resolvedPath.split('?')[0])) {
            throw new Error('La acción no tiene una API válida o faltan parámetros de la ruta. Completa el formulario.');
        }
        const hasToken = typeof window !== 'undefined' && Boolean(getAuthToken());
        const optionalAuth = TENANT_SUPERADMIN_INSERT_OPTIONAL_AUTH_IDS.has(endpoint.id);
        const response = await apiFetch(resolvedPath, {
            ...payload,
            ...(optionalAuth ? { useAuth: hasToken, logoutOn401: hasToken } : {}),
        });
        setResultData((prev) => ({ ...prev, [endpoint.id]: response }));
        presentarResultadoEndpoint(endpoint, response, deps, diosFormSourceId, opts);
        await aplicarEfectosPosteriores(endpoint, deps);
    }
    catch (error) {
        presentarErrorEndpoint(endpoint, error, deps);
    }
    finally {
        setRunning((prev) => ({ ...prev, [endpoint.id]: false }));
    }
}

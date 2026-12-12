/** Presenta el resultado o el error de un endpoint y dispara los efectos posteriores. */
import { toast } from 'react-toastify';
import { toastErrorConTransaccion, toastTransaccionDesdePayload, type TransaccionResumen, } from '@/app/hooks/gobernanza/support/gobernanzaTransaccionToast';
import { notificarResultadoAlta } from '@/app/services/acceso/resultadoCorreo';
import { esEndpointAltaTenantPanel } from '@/app/services/gobernanza/support/tenantSuperAdminInsertEndpoints';
import type { EndpointSpec, RunEndpointOpts } from '@/app/types/gobernanza/support/parametrosGobernanzaTypes';
import { esDesactivarOEliminarHerencia, ocultaJsonDeResultado } from '@/app/hooks/gobernanza/support/ejecucionEndpoint/endpointsEjecucion';
import type { RunEndpointDeps } from '@/app/hooks/gobernanza/support/ejecucionEndpoint/tiposEjecucion';

/** Respuesta del API: su forma depende del endpoint ejecutado. */
type RespuestaEndpoint = Awaited<ReturnType<typeof import('@/app/services/api').apiFetch>>;

type DepsPresentacion = Pick<RunEndpointDeps, 'setResult' | 'setReglasPoliticasRuntimeSel' | 'tenantGlobalActor' | 'getDiosReglaTenantsSel' |
    'getFieldValue' | 'aplicarSecurityPlatformDesdeSaDiosRegla' | 'PERM_ADMIN_TENANT_GLOBAL_ACTUALIZAR_IDS'>;

/** Muestra el mensaje o el JSON que corresponde a la respuesta confirmada. */
export function presentarResultadoEndpoint(endpoint: EndpointSpec, response: RespuestaEndpoint, deps: DepsPresentacion, diosFormSourceId: string, opts?: RunEndpointOpts): void {
    const { setResult, setReglasPoliticasRuntimeSel, tenantGlobalActor, getDiosReglaTenantsSel, getFieldValue, aplicarSecurityPlatformDesdeSaDiosRegla, PERM_ADMIN_TENANT_GLOBAL_ACTUALIZAR_IDS, } = deps;
    if (response?.configuracionAlta?.estado === 'pendiente' || response?.correoEnvio?.estado === 'fallido' || response?.correoVerificacionEnviado === false) {
        // Se conserva el resultado confirmado y el refresco posterior, mostrando advertencia de correo.
        setResult((prev) => ({ ...prev, [endpoint.id]: JSON.stringify(response, null, 2) }));
        notificarResultadoAlta(response, `${endpoint.title} ejecutado`);
    }
    else if (opts?.diosSyncCompleta && endpoint.id === 'tenant-actualizar-dios-reglas') {
        setResult((prev) => ({ ...prev, [endpoint.id]: '' }));
        setReglasPoliticasRuntimeSel((prev) => ({ ...prev, [diosFormSourceId]: [] }));
        const jwtSaSync = String(tenantGlobalActor?.tenantSuperAdminId || '').trim();
        const selectedSaSync = getDiosReglaTenantsSel(diosFormSourceId)[0] ||
            getFieldValue(diosFormSourceId, 'tenantSuperAdmin').trim() ||
            jwtSaSync;
        aplicarSecurityPlatformDesdeSaDiosRegla(diosFormSourceId, selectedSaSync);
        const operacion = String((response as {
            operacion?: string;
        })?.operacion || '').trim();
        toast.success(operacion === 'creada'
            ? 'Regla DIOS creada y sincronizada con todas las vistas activas (securityPlatform desde config NVL del tenant).'
            : 'Regla DIOS sincronizada con todas las vistas activas (securityPlatform desde config NVL del tenant).');
    }
    else if (endpoint.id === 'tenant-crear-dios-reglas') {
        setResult((prev) => ({ ...prev, [endpoint.id]: '' }));
        const msg = String(response?.msg || '').trim() || 'Regla DIOS creada correctamente.';
        toast.success(msg);
    }
    else if (endpoint.id === 'tenant-actualizar-global-reglas' ||
        endpoint.id === 'tenant-crear-global-reglas') {
        setResult((prev) => ({ ...prev, [endpoint.id]: '' }));
        toast.success(endpoint.id === 'tenant-actualizar-global-reglas'
            ? String(response?.msg || 'Regla actualizada correctamente.')
            : String(response?.msg || `${endpoint.title} ejecutado`));
    }
    else if (esEndpointAltaTenantPanel(endpoint.id)) {
        setResult((prev) => ({ ...prev, [endpoint.id]: '' }));
        const res = response as {
            msg?: string;
            transaccionResumen?: TransaccionResumen;
            data?: Record<string, unknown>;
            codigoJerarquia?: string;
        };
        if (res.transaccionResumen) {
            toastTransaccionDesdePayload(res.transaccionResumen, res.msg || `${endpoint.title} ejecutado`);
        }
        else {
            const payload = res.data && typeof res.data === 'object' ? res.data : (response as Record<string, unknown>);
            const codigo = String(payload?.codigoJerarquia || '').trim();
            const msg = String(res.msg || '').trim() || `${endpoint.title} ejecutado`;
            toast.success(codigo ? `${msg} · ${codigo}` : msg);
        }
    }
    else if (response?.transaccionResumen) {
        if (endpoint.id === 'perm-admin-tenant-global' ||
            PERM_ADMIN_TENANT_GLOBAL_ACTUALIZAR_IDS.has(endpoint.id) ||
            endpoint.id === 'perm-admin-tenant-global-desactivar' ||
            endpoint.id === 'perm-admin-tenant-global-eliminar' ||
            endpoint.id === 'perm-usuario-tenant-global') {
            setResult((prev) => ({ ...prev, [endpoint.id]: '' }));
        }
        toastTransaccionDesdePayload(response.transaccionResumen, `${endpoint.title} ejecutado`);
    }
    else if (endpoint.id === 'perm-admin-tenant-global' ||
        PERM_ADMIN_TENANT_GLOBAL_ACTUALIZAR_IDS.has(endpoint.id) ||
        endpoint.id === 'perm-admin-tenant-global-desactivar' ||
        endpoint.id === 'perm-admin-tenant-global-eliminar' ||
        endpoint.id === 'perm-usuario-tenant-global') {
        setResult((prev) => ({ ...prev, [endpoint.id]: '' }));
        toast.success(`${endpoint.title} ejecutado`);
    }
    else {
        const serialized = response === undefined
            ? JSON.stringify({ ok: true, note: 'Sin cuerpo en respuesta' }, null, 2)
            : JSON.stringify(response, null, 2);
        setResult((prev) => ({ ...prev, [endpoint.id]: serialized }));
        if (endpoint.id !== 'tenant-actualizar-global-reglas') {
            toast.success(`${endpoint.title} ejecutado`);
        }
    }
}

type DepsEfectos = Pick<RunEndpointDeps, 'setVistasDesactivarSeleccion' | 'PERM_ADMIN_TENANT_GLOBAL_ACTUALIZAR_IDS' | 'hydrateData'>;

/** Limpia la selección de vistas, avisa cambios de menú/rutas y recarga los listados tras una escritura. */
export async function aplicarEfectosPosteriores(endpoint: EndpointSpec, deps: DepsEfectos): Promise<void> {
    const { setVistasDesactivarSeleccion, PERM_ADMIN_TENANT_GLOBAL_ACTUALIZAR_IDS, hydrateData } = deps;
    if (esDesactivarOEliminarHerencia(endpoint.id)) {
        setVistasDesactivarSeleccion((prev) => {
            const next = { ...prev };
            delete next[endpoint.id];
            return next;
        });
    }
    if (typeof window !== 'undefined' && endpoint.method !== 'GET') {
        if (endpoint.id === 'perm-admin-tenant-global' ||
            PERM_ADMIN_TENANT_GLOBAL_ACTUALIZAR_IDS.has(endpoint.id) ||
            endpoint.id === 'perm-usuario-tenant-global') {
            window.dispatchEvent(new CustomEvent('user-menu-tags-updated'));
            window.dispatchEvent(new CustomEvent('admin-routes-updated'));
        }
    }
    if (endpoint.method !== 'GET') {
        try {
            await hydrateData({ force: true });
        }
        catch (hydrateErr) {
            console.error('hydrateData tras mutación:', hydrateErr);
            toast.warning('Operación guardada; no se pudieron actualizar los listados automáticamente. Pulsa «Recargar datos API».');
        }
    }
}

/** Deja el resultado en estado de error y muestra el aviso. */
export function presentarErrorEndpoint(endpoint: EndpointSpec, error: unknown, deps: Pick<RunEndpointDeps, 'setResult' | 'setResultData'>): void {
    const { setResult, setResultData } = deps;
    const msg = (error as { message?: string } | null)?.message || 'Error al ejecutar endpoint';
    setResultData((prev) => ({ ...prev, [endpoint.id]: null }));
    setResult((prev) => ({
        ...prev,
        [endpoint.id]: ocultaJsonDeResultado(endpoint.id) ? '' : JSON.stringify({ ok: false, error: msg }, null, 2),
    }));
    toastErrorConTransaccion(error, msg);
}

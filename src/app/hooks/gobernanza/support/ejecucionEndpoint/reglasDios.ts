/** Completa la solicitud de las reglas DIOS (crear y actualizar): alcance, plataforma y dominio. */
import { buildDiosReglaAlcancesPayload } from '@/app/services/gobernanza/support/diosReglaAlcanceHelpers';
import { resolverSecurityPlatformDesdeTenantSa } from '@/app/services/gobernanza/support/diosReglaAyudaHelpers';
import { getJerarquiaUsuarios } from '@/app/services/tenantUsuariosService';
import type { EndpointSpec, RunEndpointOpts } from '@/app/types/gobernanza/support/parametrosGobernanzaTypes';
import type { RunEndpointDeps, SolicitudEndpoint } from '@/app/hooks/gobernanza/support/ejecucionEndpoint/tiposEjecucion';

/** Fila de la jerarquía de usuarios usada para ubicar al principal de cada tenant. */
type FilaUsuarioJerarquia = {
    iud?: string;
    _id?: string;
    id?: string;
    usuarioPrincipalRol?: boolean;
    estado?: boolean;
    tenantSuperAdminId?: string;
};

/** El usuario principal (padre) del tenant siempre forma parte del alcance de la regla que se crea. */
async function incluirPrincipalesEnAlcances(alcances: Array<{
    tenantSuperAdmin: string;
    usuariosIds?: string[];
}>) {
    if (!alcances.some((a) => a.usuariosIds?.length))
        return;
    try {
        const res = await getJerarquiaUsuarios({ forceRefresh: true });
        const filas = (res?.usuariosPorNivel?.sa ?? []) as FilaUsuarioJerarquia[];
        for (const alcance of alcances) {
            if (!alcance.usuariosIds?.length)
                continue;
            const principales = filas
                .filter((u) => u?.usuarioPrincipalRol === true && u?.estado !== false
                && String(u?.tenantSuperAdminId || '') === alcance.tenantSuperAdmin)
                .map((u) => String(u.iud || u._id || u.id || '').trim())
                .filter(Boolean);
            alcance.usuariosIds = Array.from(new Set([...principales, ...alcance.usuariosIds]));
        }
    }
    catch {
        // Sin la lista de usuarios se envía el alcance elegido tal cual.
    }
}

type DepsReglaDios = Pick<RunEndpointDeps, 'validarAlcanceDiosRegla' | 'buildDiosReglaSaMetasMap' | 'tenantGlobalActor' |
    'getDiosReglaTenantsSel' | 'getDiosReglaUsuariosPorTenantSel' | 'tenantSuperAdminsJerarquiaCounters' | 'tenantGlobalSelects' |
    'resolveDominioTenatPorSa' | 'dominioPorSaMap' | 'diosReglaAccionesSeleccion' | 'diosReglaRecursosSeleccion' |
    'appendPoliticasRuntimeIdsToBody'>;

/** `tenant-crear-dios-reglas`: exige alcance, dominio, acciones y recursos. */
export async function aplicarReglaDiosCrear(endpoint: EndpointSpec, solicitud: SolicitudEndpoint, deps: DepsReglaDios): Promise<void> {
    const { validarAlcanceDiosRegla, buildDiosReglaSaMetasMap, tenantGlobalActor, getDiosReglaTenantsSel, getDiosReglaUsuariosPorTenantSel, tenantSuperAdminsJerarquiaCounters, tenantGlobalSelects, resolveDominioTenatPorSa, dominioPorSaMap, diosReglaAccionesSeleccion, diosReglaRecursosSeleccion, appendPoliticasRuntimeIdsToBody, } = deps;
    const { body } = solicitud;
    validarAlcanceDiosRegla(endpoint.id);
    const metaById = buildDiosReglaSaMetasMap();
    const jwtSa = String(tenantGlobalActor?.tenantSuperAdminId || '').trim();
    const tenantsMarcados = getDiosReglaTenantsSel(endpoint.id);
    const effectiveTenants = tenantsMarcados.length ? tenantsMarcados : jwtSa ? [jwtSa] : [];
    const alcances = buildDiosReglaAlcancesPayload(effectiveTenants, getDiosReglaUsuariosPorTenantSel(endpoint.id), metaById);
    await incluirPrincipalesEnAlcances(alcances);
    (body as Record<string, unknown>).alcances = alcances;
    if (alcances.length === 1) {
        (body as Record<string, unknown>).tenantSuperAdmin = alcances[0].tenantSuperAdmin;
    }
    else if (alcances.length > 1) {
        (body as Record<string, unknown>).tenantSuperAdmins = alcances.map((a) => a.tenantSuperAdmin);
    }
    const saDominio = alcances[0]?.tenantSuperAdmin || jwtSa;
    const spFromConfig = resolverSecurityPlatformDesdeTenantSa(saDominio, tenantSuperAdminsJerarquiaCounters, tenantGlobalSelects.nvlGeneracionTenant || []);
    (body as Record<string, unknown>).securityPlatform = spFromConfig;
    const dominio = resolveDominioTenatPorSa(dominioPorSaMap, saDominio);
    if (!dominio) {
        throw new Error('El tenant SuperAdmin seleccionado no tiene apisDominios parametrizado. Asigna dominio al tenant antes de guardar la regla.');
    }
    (body as Record<string, unknown>).dominioTenatGlobales = dominio;
    const selAcc = diosReglaAccionesSeleccion[endpoint.id] ?? [];
    if (!selAcc.length) {
        throw new Error('Selecciona al menos una acción para la regla DIOS (catálogo de acciones).');
    }
    (body as Record<string, unknown>).accionesSeleccionadas = selAcc;
    const selRec = diosReglaRecursosSeleccion[endpoint.id] ?? [];
    if (!selRec.length) {
        throw new Error('Selecciona al menos un recurso (vista/ruta) para la regla DIOS (catálogo de recursos).');
    }
    (body as Record<string, unknown>).recursosSeleccionadas = selRec;
    appendPoliticasRuntimeIdsToBody(endpoint.id, body as Record<string, unknown>);
    if (alcances.length > 1) {
        const dominiosBatch = [
            ...new Set(alcances.map((a) => resolveDominioTenatPorSa(dominioPorSaMap, a.tenantSuperAdmin))),
        ].filter(Boolean);
        if (dominiosBatch.length > 1) {
            throw new Error('Los tenants SuperAdmin seleccionados no comparten el mismo dominio. Elige uno solo o tenants con dominio igual.');
        }
    }
}

/** `tenant-actualizar-dios-reglas`: toma el alcance del formulario origen cuando es una sincronización. */
export function aplicarReglaDiosActualizar(endpoint: EndpointSpec, solicitud: SolicitudEndpoint, deps: DepsReglaDios, diosFormSourceId: string, opts?: RunEndpointOpts): void {
    const { validarAlcanceDiosRegla, buildDiosReglaSaMetasMap, tenantGlobalActor, getDiosReglaTenantsSel, getDiosReglaUsuariosPorTenantSel, tenantSuperAdminsJerarquiaCounters, tenantGlobalSelects, resolveDominioTenatPorSa, dominioPorSaMap, appendPoliticasRuntimeIdsToBody, } = deps;
    const { body } = solicitud;
    validarAlcanceDiosRegla(diosFormSourceId);
    const metaById = buildDiosReglaSaMetasMap();
    const jwtSa = String(tenantGlobalActor?.tenantSuperAdminId || '').trim();
    const tenantsMarcados = getDiosReglaTenantsSel(diosFormSourceId);
    const effectiveTenants = tenantsMarcados.length ? tenantsMarcados : jwtSa ? [jwtSa] : [];
    const alcances = buildDiosReglaAlcancesPayload(effectiveTenants, getDiosReglaUsuariosPorTenantSel(diosFormSourceId), metaById);
    (body as Record<string, unknown>).alcances = alcances;
    if (alcances.length === 1) {
        (body as Record<string, unknown>).tenantSuperAdmin = alcances[0].tenantSuperAdmin;
    }
    else if (alcances.length > 1) {
        (body as Record<string, unknown>).tenantSuperAdmins = alcances.map((a) => a.tenantSuperAdmin);
    }
    const saDominioUpd = alcances[0]?.tenantSuperAdmin || jwtSa;
    (body as Record<string, unknown>).securityPlatform = resolverSecurityPlatformDesdeTenantSa(saDominioUpd, tenantSuperAdminsJerarquiaCounters, tenantGlobalSelects.nvlGeneracionTenant || []);
    if (opts?.diosSyncCompleta) {
        (body as Record<string, unknown>).politicasRuntimeIds = [];
    }
    else {
        appendPoliticasRuntimeIdsToBody(endpoint.id, body as Record<string, unknown>);
    }
    const dominioUpd = resolveDominioTenatPorSa(dominioPorSaMap, saDominioUpd);
    if (!dominioUpd) {
        throw new Error('El tenant SuperAdmin seleccionado no tiene apisDominios parametrizado. Asigna dominio al tenant antes de guardar la regla.');
    }
    (body as Record<string, unknown>).dominioTenatGlobales = dominioUpd;
}

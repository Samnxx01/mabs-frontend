/** Reglas del tenant global: permisos dentro del techo del SA y regla propia por usuario. */
import { resolverSecurityPlatformDesdeTenantSa } from '@/app/services/gobernanza/support/diosReglaAyudaHelpers';
import { idsPermisoRefsCoinciden, isTenantSuperAdminScopeOption, toMongoIdQueryParam } from '@/app/services/gobernanza/support/parametrosGobernanzaPureHelpers';
import type { EndpointSpec, PermisoItem } from '@/app/types/gobernanza/support/parametrosGobernanzaTypes';
import type { PayloadEndpoint, RunEndpointDeps, SolicitudEndpoint } from '@/app/hooks/gobernanza/support/ejecucionEndpoint/tiposEjecucion';

type DepsPermisosReglas = Pick<RunEndpointDeps, 'getPermisosCatalog' | 'getCatalogSelection' | 'resolveSaParaReglasGlobalesEndpoint' |
    'actualizarReglasGlobalesSoloLectura' | 'findReglaTechoJerarquiaSa' | 'appendPoliticasRuntimeIdsToBody'>;

/** Crear o actualizar reglas: exige vistas y acciones marcadas y permitidas por el tenant padre. */
export function aplicarPermisosReglasGlobales(endpoint: EndpointSpec, solicitud: SolicitudEndpoint, deps: DepsPermisosReglas): void {
    const { getPermisosCatalog, getCatalogSelection, resolveSaParaReglasGlobalesEndpoint, actualizarReglasGlobalesSoloLectura, findReglaTechoJerarquiaSa, appendPoliticasRuntimeIdsToBody, } = deps;
    const { body } = solicitud;
    const { vistasCatalogo } = getPermisosCatalog(endpoint.id);
    const selected = getCatalogSelection(endpoint.id);
    let vistasBase = selected.vistas;
    const accionesBase = selected.acciones;
    if (!vistasBase.length || !accionesBase.length) {
        throw new Error('Marca por check al menos una vista y una acción permitidas por el tenant padre');
    }
    if (endpoint.id === 'tenant-actualizar-global-reglas') {
        const saSel = resolveSaParaReglasGlobalesEndpoint(endpoint.id);
        const hayTecho = !!(saSel && !actualizarReglasGlobalesSoloLectura() && findReglaTechoJerarquiaSa(saSel));
        if (hayTecho) {
            // vistasCatalogo ya fue construido con aplicarTechoJerarquia aplicado; usarlo como
            // set permitido evita el mismatch raw-ObjectId vs iud-cifrado que causaba falsos positivos.
            const techoIds = new Set(vistasCatalogo.map((v) => v.id));
            const dentroDelTecho = vistasBase.filter((vid: string) => techoIds.has(vid) || vistasCatalogo.some((v) => idsPermisoRefsCoinciden(v.id, vid)));
            // La selección se arrastra de la regla ya guardada (puede traer más vistas que el techo actual del SA) y
            // el selector solo lista las del techo, así que esas vistas no se pueden desmarcar. El techo es un límite:
            // lo que lo excede no se envía (nunca se amplía el alcance) y el guardado continúa con el resto.
            if (dentroDelTecho.length !== vistasBase.length) {
                vistasBase = dentroDelTecho;
            }
            if (!vistasBase.length) {
                throw new Error('Ninguna de las vistas marcadas está permitida por el techo del SA padre');
            }
        }
    }
    const permisosReglas = vistasBase
        .map((vistaId) => ({ vistaId, accionId: accionesBase }))
        .filter((p) => p.vistaId && p.accionId.length > 0);
    if (!permisosReglas.length)
        throw new Error('Debes seleccionar al menos una vista con acciones');
    body.permisos = permisosReglas;
    appendPoliticasRuntimeIdsToBody(endpoint.id, body as Record<string, unknown>);
}

/** Actualizar reglas: exige la regla elegida y el SA, y fija el tenant en el cuerpo. */
export function aplicarReglaSeleccionada(endpoint: EndpointSpec, solicitud: SolicitudEndpoint, deps: Pick<RunEndpointDeps, 'getFieldValue' | 'resolveSaParaReglasGlobalesEndpoint'>): void {
    const { getFieldValue, resolveSaParaReglasGlobalesEndpoint } = deps;
    const { body } = solicitud;
    const ruleId = getFieldValue(endpoint.id, 'x-regla-id').trim();
    if (!ruleId)
        throw new Error('Selecciona la regla a actualizar (x-regla-id)');
    const saSeleccionado = resolveSaParaReglasGlobalesEndpoint(endpoint.id);
    if (!saSeleccionado)
        throw new Error('Selecciona el TenantSuperAdmin (SA) de la regla');
    body.tenantSuperAdmin = toMongoIdQueryParam(saSeleccionado);
    delete body.tenantGlobal;
}

/** Crear reglas: sin contexto y solo contra un tenant global real. */
export function aplicarContextoReglaNueva(solicitud: SolicitudEndpoint): void {
    const { body } = solicitud;
    body.contextoDefi = null;
    const tgRaw = String(body.tenantGlobal ?? '').trim();
    if (isTenantSuperAdminScopeOption(tgRaw)) {
        throw new Error('Para crear la regla elige un tenant global destino (ID real). La opción «tenantSuperAdmin (DIOS)» solo sirve para cargar vistas desde la regla DIOS; el API exige tenantGlobal MongoId.');
    }
}

type DepsReglaUsuario = Pick<RunEndpointDeps, 'resolveSaParaReglasGlobalesEndpoint' | 'getDiosReglaUsuariosPorTenantSel' | 'ruleCatalog' |
    'getFieldValue' | 'resolveDominioTenatPorSa' | 'dominioPorSaMap' | 'tenantSuperAdminsJerarquiaCounters' | 'tenantGlobalSelects'>;

/**
 * Con un usuario elegido, guardar crea una regla con ese usuario y el tenant (no actualiza la regla del tenant).
 * Modifica ruta, cabeceras y payload cuando corresponde.
 */
export function derivarReglaDeUsuario(endpoint: EndpointSpec, solicitud: SolicitudEndpoint, payload: PayloadEndpoint, deps: DepsReglaUsuario): void {
    const { resolveSaParaReglasGlobalesEndpoint, getDiosReglaUsuariosPorTenantSel, ruleCatalog, getFieldValue, resolveDominioTenatPorSa, dominioPorSaMap, tenantSuperAdminsJerarquiaCounters, tenantGlobalSelects, } = deps;
    const { body, headers } = solicitud;
    const saRegla = resolveSaParaReglasGlobalesEndpoint(endpoint.id);
    const usuarioElegido = String((getDiosReglaUsuariosPorTenantSel(endpoint.id)[saRegla] ?? [])[0] || '').trim();
    // Si la regla elegida ya es la de ese usuario, se actualiza (PUT); si no, se crea la suya.
    const reglaElegida = (ruleCatalog as Record<string, { usuariosAlcanceIds?: unknown } | undefined>)?.[getFieldValue(endpoint.id, 'x-regla-id').trim()];
    const yaEsDelUsuario = (Array.isArray(reglaElegida?.usuariosAlcanceIds) ? reglaElegida.usuariosAlcanceIds : [])
        .some((u: unknown) => idsPermisoRefsCoinciden((u as { _id?: unknown } | null)?._id || u, usuarioElegido));
    if (saRegla && usuarioElegido && !yaEsDelUsuario) {
        const permisosSel = Array.isArray(body.permisos) ? (body.permisos as PermisoItem[]) : [];
        const dominioRegla = resolveDominioTenatPorSa(dominioPorSaMap, saRegla);
        if (!dominioRegla) {
            throw new Error('El tenant SuperAdmin seleccionado no tiene apisDominios parametrizado. Asigna dominio al tenant antes de guardar la regla.');
        }
        solicitud.resolvedPath = '/api/config/tenant/tipo/crear/dios/reglas/jerarquia/roles';
        payload.method = 'POST';
        delete headers['x-regla-id'];
        payload.body = {
            tenantSuperAdmin: saRegla,
            alcances: [{ tenantSuperAdmin: saRegla, usuariosIds: [usuarioElegido] }],
            securityPlatform: resolverSecurityPlatformDesdeTenantSa(saRegla, tenantSuperAdminsJerarquiaCounters, tenantGlobalSelects.nvlGeneracionTenant || []),
            dominioTenatGlobales: dominioRegla,
            recursosSeleccionadas: [...new Set(permisosSel.map((p) => p.vistaId).filter(Boolean))],
            accionesSeleccionadas: [...new Set(permisosSel.flatMap((p) => p.accionId || []).filter(Boolean))],
            politicasRuntimeIds: Array.isArray(body.politicasRuntimeIds) ? body.politicasRuntimeIds : [],
        };
    }
}

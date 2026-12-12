/** Asignación de permisos a usuarios finales (`perm-usuario-tenant-global`). */
import { collectFormularioLikeNodes, getModuloNodes } from '@/app/services/gobernanza/support/parametrosGobernanzaPureHelpers';
import type { EndpointSpec } from '@/app/types/gobernanza/support/parametrosGobernanzaTypes';
import type { RunEndpointDeps, SolicitudEndpoint } from '@/app/hooks/gobernanza/support/ejecucionEndpoint/tiposEjecucion';

type DepsPermisoUsuario = Pick<RunEndpointDeps, 'actorEsTenantSuperAdmin' | 'actorEsTenantGlobalScope' | 'getFieldValue' |
    'getPermisosCatalog' | 'getCatalogSelection' | 'recortarSeleccionAlTechoRegla' | 'resolveReglaTechoPermUsuario' |
    'suiteSelByEndpoint' | 'rutasJerarquia' | 'usuariosDestinoSel'>;

/** Valida el alcance de la sesión y arma vistas, acciones, suite y usuarios destino dentro del techo de la regla. */
export function aplicarPermisoUsuario(endpoint: EndpointSpec, solicitud: SolicitudEndpoint, deps: DepsPermisoUsuario): void {
    const { actorEsTenantSuperAdmin, actorEsTenantGlobalScope, getFieldValue, getPermisosCatalog, getCatalogSelection, recortarSeleccionAlTechoRegla, resolveReglaTechoPermUsuario, suiteSelByEndpoint, rutasJerarquia, usuariosDestinoSel, } = deps;
    const { body } = solicitud;
    const esSA = actorEsTenantSuperAdmin();
    const esTG = actorEsTenantGlobalScope();
    if (!esSA && !esTG) {
        throw new Error('Solo tenantSuperAdmin o tenantGlobal pueden ejecutar esta operacion');
    }
    if (esTG) {
        const tenantCorporativoScope = getFieldValue(endpoint.id, 'tenantCorporativoScope').trim();
        if (!tenantCorporativoScope)
            throw new Error('Selecciona tenantCorporativo');
        const herenciaGlobalRef = getFieldValue(endpoint.id, 'heredaGlobal').trim();
        if (herenciaGlobalRef)
            body.herenciaGlobalRefId = herenciaGlobalRef;
        body.tenantCorporativoId = tenantCorporativoScope;
    }
    else {
        const tenantGlobalScope = getFieldValue(endpoint.id, 'tenantGlobalScope').trim();
        if (!tenantGlobalScope)
            throw new Error('Selecciona tenantGlobal');
        body.tenantGlobalId = tenantGlobalScope;
    }
    const { vistasCatalogo, accionesCatalogo } = getPermisosCatalog(endpoint.id);
    if (!vistasCatalogo.length) {
        throw new Error('No hay vistas disponibles para asignar');
    }
    const selected = getCatalogSelection(endpoint.id);
    const vistasBase = selected.vistas.length ? selected.vistas : vistasCatalogo.map((v) => v.id);
    const accionesBase = selected.acciones.length ? selected.acciones : accionesCatalogo.map((a) => a.id);
    const recortado = recortarSeleccionAlTechoRegla(endpoint.id, vistasBase, accionesBase);
    if (resolveReglaTechoPermUsuario(endpoint.id) &&
        (recortado.vistas.length !== vistasBase.length || recortado.acciones.length !== accionesBase.length)) {
        throw new Error('La selección incluye vistas o acciones fuera del techo de la regla');
    }
    body.vistasSeleccionadas = recortado.vistas;
    body.accionesSeleccionadas = recortado.acciones;
    const suiteId = suiteSelByEndpoint[endpoint.id] || '';
    if (suiteId) {
        body.suiteId = suiteId;
        const suiteNodo = rutasJerarquia.find((s) => s._id === suiteId);
        if (suiteNodo) {
            const vistasSet = new Set<string>(body.vistasSeleccionadas as string[]);
            body.vistasPorModulo = getModuloNodes(suiteNodo)
                .map((modulo) => ({
                moduloId: modulo._id,
                vistas: collectFormularioLikeNodes(modulo.children || [])
                    .map((f) => String(f._id))
                    .filter((fid) => vistasSet.has(fid)),
            }))
                .filter((m) => m.vistas.length > 0);
        }
    }
    const usuariosSel = usuariosDestinoSel[endpoint.id] || [];
    if (usuariosSel.length > 1) {
        body.usuariosDestinoIds = usuariosSel;
    }
    else if (usuariosSel.length === 1) {
        body.usuarioDestinoId = usuariosSel[0];
    }
    const heredaGlobalRef = getFieldValue(endpoint.id, 'heredaGlobal').trim();
    if (heredaGlobalRef) {
        body.heredaGlobal = heredaGlobalRef;
        body.herenciaId = heredaGlobalRef;
    }
}

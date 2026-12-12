import { safeAccionEtiqueta, type Accion, type Vista } from '@/app/services/gobernanza/support/parametrosGobernanzaPureHelpers';
import { catalogoDeHerencia, vistasDesdeArbol, type IndiceVistas } from './indiceVistas';
import type { CatalogoPermisos, PermisosCatalogDeps } from './tiposPermisosCatalog';

/** Catálogo para `perm-usuario-tenant-global`: la regla techo manda; si no, la herencia seleccionada o del alcance. */
export function catalogoPermUsuario(deps: PermisosCatalogDeps, indice: IndiceVistas, endpointId: string): CatalogoPermisos {
    const { vistas, rutasJerarquia, acciones, ruleCatalog, herenciasUsuario, tenantGlobalActor, getFieldValue, actorEsTenantGlobalScope, actorEsTenantSuperAdmin, getHeredaOptionsPermitidasPorTenantGlobal, getHerenciaGlobalOpcionesParaTG, resolveReglaTechoPermUsuario } = deps;
    const { resolveVistaCatalogByIds } = indice;
    const getId = (value: any): string => String(value?._id || value || '').trim();
    const reglaTecho = resolveReglaTechoPermUsuario(endpointId);
    if (reglaTecho) {
        const recursoIds = (Array.isArray(reglaTecho?.recurso) ? reglaTecho.recurso : [])
            .map((v: any) => getId(v))
            .filter(Boolean);
        const accionIds = (Array.isArray(reglaTecho?.accionesUsu) ? reglaTecho.accionesUsu : [])
            .map((a: any) => getId(a))
            .filter(Boolean);
        const accionByIdTecho = new Map(acciones.map((a) => [a.id, a]));
        const vistasDesdeRegla = resolveVistaCatalogByIds(recursoIds);
        const accionesDesdeRegla = accionIds.length
            ? accionIds.map((aid: string) => accionByIdTecho.get(aid) || { id: aid, label: aid, method: '' })
            : [];
        if (vistasDesdeRegla.length) {
            return { vistasCatalogo: vistasDesdeRegla, accionesCatalogo: accionesDesdeRegla };
        }
        if (recursoIds.length > 0) {
            return { vistasCatalogo: [], accionesCatalogo: [] };
        }
    }
    const selectedHeredaGlobal = getFieldValue(endpointId, 'heredaGlobal').trim();
    const selectedEsReglaCatalogo = !!(selectedHeredaGlobal && ruleCatalog[selectedHeredaGlobal]);
    const usarSeleccionComoFuenteCatalogo = selectedHeredaGlobal &&
        (actorEsTenantGlobalScope() || selectedEsReglaCatalogo || endpointId !== 'perm-usuario-tenant-global');
    const sourceIds = usarSeleccionComoFuenteCatalogo
        ? [selectedHeredaGlobal]
        : actorEsTenantGlobalScope()
            ? getHerenciaGlobalOpcionesParaTG().map((opt) => String(opt.id || '').trim()).filter(Boolean)
            : getHeredaOptionsPermitidasPorTenantGlobal(getFieldValue(endpointId, 'tenantGlobalScope').trim())
                .map((opt) => String(opt.id || '').trim())
                .filter(Boolean);
    const vistasMap = new Map<string, Vista>();
    const accionesMap = new Map<string, Accion>();
    const accionById = new Map(acciones.map((a) => [a.id, a]));
    const addVista = (vista: Vista | null | undefined) => {
        if (vista?.id && !vistasMap.has(vista.id))
            vistasMap.set(vista.id, vista);
    };
    const addAccion = (accion: Accion | null | undefined) => {
        if (accion?.id && !accionesMap.has(accion.id))
            accionesMap.set(accion.id, accion);
    };
    if (!selectedHeredaGlobal && actorEsTenantGlobalScope()) {
        sourceIds.forEach((sourceId) => {
            const herencia = herenciasUsuario.find((h: any) => String(h?.iud || h?._id || '').trim() === sourceId);
            if (!herencia)
                return;
            (Array.isArray(herencia?.vistas) ? herencia.vistas : []).forEach((v: any) => {
                const id = getId(v);
                if (!id)
                    return;
                addVista({ id, label: String(v?.name || v?.path || id), path: String(v?.path || '') });
            });
            (Array.isArray(herencia?.acciones) ? herencia.acciones : []).forEach((a: any) => {
                const id = getId(a);
                if (!id)
                    return;
                addAccion({ id, label: safeAccionEtiqueta(a?.etiquetas, String(a?.method || id)), method: String(a?.method || '') });
            });
        });
        // Si hay vistas de herencias propias del TG, retornarlas; sino caer al last resort
        if (vistasMap.size > 0) {
            return { vistasCatalogo: Array.from(vistasMap.values()), accionesCatalogo: Array.from(accionesMap.values()) };
        }
    }
    if (!selectedHeredaGlobal && !actorEsTenantGlobalScope()) {
        sourceIds.forEach((sourceId) => {
            const herenciaDirectaSA = herenciasUsuario.find((h: any) => String(h?.iud || h?._id || '').trim() === sourceId);
            const herenciaConDatos = herenciaDirectaSA || herenciasUsuario.find((h: any) => {
                const heredaId = String(h?.heredaGlobal?._id || h?.heredaGlobal || '').trim();
                return heredaId === sourceId && Array.isArray(h?.vistas) && h.vistas.length > 0;
            });
            if (herenciaConDatos) {
                (Array.isArray(herenciaConDatos?.vistas) ? herenciaConDatos.vistas : []).forEach((v: any) => {
                    const id = getId(v);
                    if (!id)
                        return;
                    addVista({ id, label: String(v?.name || v?.path || id), path: String(v?.path || '') });
                });
                (Array.isArray(herenciaConDatos?.acciones) ? herenciaConDatos.acciones : []).forEach((a: any) => {
                    const id = getId(a);
                    if (!id)
                        return;
                    addAccion({ id, label: safeAccionEtiqueta(a?.etiquetas, String(a?.method || id)), method: String(a?.method || '') });
                });
                return;
            }
            const rule = ruleCatalog[sourceId];
            if (!rule)
                return;
            const recursoIds = (Array.isArray(rule?.recurso) ? rule.recurso : [])
                .map((v: any) => getId(v))
                .filter(Boolean);
            const accionIds = (Array.isArray(rule?.accionesUsu) ? rule.accionesUsu : [])
                .map((a: any) => getId(a))
                .filter(Boolean);
            resolveVistaCatalogByIds(recursoIds).forEach(addVista);
            accionIds
                .map((id: string) => accionById.get(id) || { id, label: id, method: '' })
                .forEach(addAccion);
        });
        if (vistasMap.size || accionesMap.size) {
            return { vistasCatalogo: Array.from(vistasMap.values()), accionesCatalogo: Array.from(accionesMap.values()) };
        }
    }
    // TG scope: la herencia seleccionada ES el _id del registro herenciaGlobal (no tiene campo heredaGlobal)
    if (actorEsTenantGlobalScope()) {
        const herencia = herenciasUsuario.find((h: any) => String(h?.iud || h?._id || '').trim() === selectedHeredaGlobal);
        if (herencia) {
            const { vistasCatalogo, accionesCatalogo } = catalogoDeHerencia(herencia, getId);
            if (vistasCatalogo.length && accionesCatalogo.length) {
                return { vistasCatalogo, accionesCatalogo };
            }
        }
        // Sin herencia con datos: caer al last resort para mostrar todas las rutasSeguridad
    }
    // SA scope: buscar primero por _id directo (herenciaGlobal directa del tenant)
    // y como fallback por campo h.heredaGlobal (referencia a regla - estilo antiguo)
    const herenciaDirectaSA = herenciasUsuario.find((h: any) => String(h?.iud || h?._id || '').trim() === selectedHeredaGlobal);
    const herenciaConDatos = herenciaDirectaSA || herenciasUsuario.find((h: any) => {
        const heredaId = String(h?.heredaGlobal?._id || h?.heredaGlobal || '').trim();
        return heredaId === selectedHeredaGlobal && Array.isArray(h?.vistas) && h.vistas.length > 0;
    });
    if (herenciaConDatos) {
        // Para SA: el techo del catálogo es la REGLA padre (66 vistas), no la herencia (45).
        // La herencia es un subconjunto de la regla — mostrar todas las vistas de la regla
        // para que el SA pueda ampliar/modificar la asignación de la herencia.
        const ruleRef = String(herenciaConDatos?.heredaGlobal?._id || herenciaConDatos?.heredaGlobal || '').trim();
        const parentRule = ruleRef ? ruleCatalog[ruleRef] : null;
        if (parentRule) {
            const recursoIds = (Array.isArray(parentRule?.recurso) ? parentRule.recurso : [])
                .map((v: any) => getId(v))
                .filter(Boolean);
            const accionIds = (Array.isArray(parentRule?.accionesUsu) ? parentRule.accionesUsu : [])
                .map((a: any) => getId(a))
                .filter(Boolean);
            const accionByIdMap = new Map(acciones.map((a) => [a.id, a]));
            const vistasDesdeRegla = resolveVistaCatalogByIds(recursoIds);
            const accionesDesdeRegla = accionIds.length
                ? accionIds.map((id: string) => accionByIdMap.get(id) || { id, label: id, method: '' })
                : acciones;
            if (vistasDesdeRegla.length) {
                return { vistasCatalogo: vistasDesdeRegla, accionesCatalogo: accionesDesdeRegla };
            }
        }
        // Sin regla padre resolvible: usar vistas de la herencia directamente como catálogo
        const { vistasCatalogo, accionesCatalogo } = catalogoDeHerencia(herenciaConDatos, getId);
        if (vistasCatalogo.length && accionesCatalogo.length) {
            return { vistasCatalogo, accionesCatalogo };
        }
    }
    // Fallback: si la herencia no trae datos, usar recurso/acciones de la regla.
    const rule = ruleCatalog[selectedHeredaGlobal];
    if (rule) {
        const recursoIds = (Array.isArray(rule?.recurso) ? rule.recurso : [])
            .map((v: any) => getId(v))
            .filter(Boolean);
        const accionIds = (Array.isArray(rule?.accionesUsu) ? rule.accionesUsu : [])
            .map((a: any) => getId(a))
            .filter(Boolean);
        const accionById = new Map(acciones.map((a) => [a.id, a]));
        const vistasCatalogo = resolveVistaCatalogByIds(recursoIds);
        const accionesCatalogo = accionIds.length
            ? accionIds.map((id: string) => accionById.get(id) || { id, label: id, method: '' })
            : [];
        if (vistasCatalogo.length) {
            return { vistasCatalogo, accionesCatalogo };
        }
        // La regla tiene vistas pero todas están inactivas → informar sin catálogo
        if (recursoIds.length > 0) {
            return { vistasCatalogo: [], accionesCatalogo: [] };
        }
    }
    // Last resort: solo para SA puro sin tenantGlobal ni tenantCorporativo en el JWT.
    // Si el JWT trae tenant, no se debe exponer el catalogo completo.
    const esSaPuro = actorEsTenantSuperAdmin()
        && !String(tenantGlobalActor?.tenantGlobalId || '').trim()
        && !String(tenantGlobalActor?.tenantCorporativoId || '').trim();
    if (esSaPuro) {
        // Derivar vistas desde rutasJerarquia (incluye rutas nuevas no enlazadas a contextos aun)
        // Derivar vistas desde rutasJerarquia (incluye rutas nuevas no enlazadas a contextos aun)
        const allFromTree = vistasDesdeArbol(rutasJerarquia);
        const sourceVistas = allFromTree.length ? allFromTree : vistas;
        if (sourceVistas.length)
            return { vistasCatalogo: sourceVistas, accionesCatalogo: acciones };
    }
    return { vistasCatalogo: [], accionesCatalogo: [] };
}

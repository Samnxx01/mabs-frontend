import { idsPermisoRefsCoinciden, isTenantSuperAdminScopeOption, type CatalogSelection, type PermisoItem } from "@/app/services/gobernanza/support/parametrosGobernanzaPureHelpers";
import type { CatalogoReglas } from "@/app/services/gobernanza/support/gobernanzaTiposCompartidos";
import { normalizarTenantsSaMismoDominio } from "@/app/services/gobernanza/support/parametrosGobernanzaRuleCatalog";
import { toast } from "react-toastify";
import type { crearSelectoresReglasGobernanza } from '@/app/services/gobernanza/selectoresReglasGobernanzaService';
import type { crearFormulariosGobernanza } from '@/app/hooks/gobernanza/crearFormulariosGobernanza';
import type { useEstadoHerenciasGobernanza } from './useEstadoHerenciasGobernanza';
import type { useEstadoTenantsGobernanza } from './useEstadoTenantsGobernanza';
import type { useEstadoReglasGobernanza } from './useEstadoReglasGobernanza';
import type { crearSelectoresPermisosGobernanza } from '@/app/services/gobernanza/selectoresPermisosGobernanzaService';

type Opciones = Pick<ReturnType<typeof crearSelectoresReglasGobernanza>, 'actualizarReglasGlobalesSoloLectura' | 'findReglaJerarquiaPorSa' | 'findReglaViewPorTenantGlobal' | 'resolveTenantGlobalParaReglasEndpoint' | 'getFieldValue' | 'resolveTenantGlobalIdFromRule' | 'normTenantIdReglas' | 'getReglasFiltradasPorTenant' | 'consultaReglasGlobalesRamaCorporativo' | 'getCatalogSelection'>
  & Pick<ReturnType<typeof crearFormulariosGobernanza>, 'applyRuleToForm'>
  & Pick<ReturnType<typeof useEstadoHerenciasGobernanza>, 'saFilterByEndpoint' | 'setTenantFilterByEndpoint' | 'setDeltaByEndpoint' | 'setVistasDesactivarSeleccion'>
  & Pick<ReturnType<typeof useEstadoTenantsGobernanza>, 'tenantGlobalActor'>
  & Pick<ReturnType<typeof useEstadoReglasGobernanza>, 'ruleCatalog' | 'setReglasPoliticasRuntimeSel' | 'dominioPorSaMap' | 'setDiosReglaTenantsSel' | 'setDiosReglaUsuariosPorTenantSel'>
  & Pick<ReturnType<typeof crearSelectoresPermisosGobernanza>, 'resolveReglaTechoPermUsuario'>
  & {
  setFieldValue: (endpointId: string, key: string, value: string) => void;
  setCatalogSelectionFor: (endpointId: string, next: CatalogSelection) => void;
  setPermisos: (endpointId: string, value: PermisoItem[]) => void;
};

/** Selección de reglas, catálogo, políticas de ejecución y tenants del formulario. */
export function crearSeleccionReglasGobernanza(opciones: Opciones) {
    const {
        actualizarReglasGlobalesSoloLectura, findReglaJerarquiaPorSa, setFieldValue, applyRuleToForm,
        saFilterByEndpoint, tenantGlobalActor, findReglaViewPorTenantGlobal,
        resolveTenantGlobalParaReglasEndpoint, getFieldValue, ruleCatalog, resolveTenantGlobalIdFromRule,
        normTenantIdReglas, getReglasFiltradasPorTenant, consultaReglasGlobalesRamaCorporativo,
        resolveReglaTechoPermUsuario, getCatalogSelection, setCatalogSelectionFor,
        setReglasPoliticasRuntimeSel, dominioPorSaMap, setDiosReglaTenantsSel,
        setDiosReglaUsuariosPorTenantSel, setTenantFilterByEndpoint, setDeltaByEndpoint, setPermisos,
        setVistasDesactivarSeleccion,
    } = opciones;
    const seleccionarReglaJerarquiaPorSaActualizar = (endpointId: string, saId: string, catalogOverride?: CatalogoReglas): void => {
        if (endpointId !== 'tenant-actualizar-global-reglas')
            return;
        if (actualizarReglasGlobalesSoloLectura())
            return;
        const match = findReglaJerarquiaPorSa(saId, catalogOverride);
        if (!match?.id)
            return;
        setFieldValue(endpointId, 'x-regla-id', match.id);
        applyRuleToForm(endpointId, match.id, catalogOverride);
    };
    const seleccionarReglaParametrizadaPorTenantActualizar = (endpointId: string, tenantId: string, catalogOverride?: CatalogoReglas): void => {
        if (endpointId !== 'tenant-actualizar-global-reglas')
            return;
        const tg = String(tenantId || '').trim();
        if (!tg || isTenantSuperAdminScopeOption(tg))
            return;
        const saSel = String(saFilterByEndpoint[endpointId] || tenantGlobalActor?.tenantSuperAdminId || '').trim();
        const match = findReglaViewPorTenantGlobal(tg, saSel, catalogOverride);
        if (!match?.id)
            return;
        setFieldValue(endpointId, 'x-regla-id', match.id);
        applyRuleToForm(endpointId, match.id, catalogOverride);
    };
    const ensureReglaSeleccionadaParaVista = (endpointId: string): void => {
        if (endpointId !== 'tenant-actualizar-global-reglas' &&
            endpointId !== 'tenant-desactivar-global-reglas' &&
            endpointId !== 'tenant-eliminar-global-reglas')
            return;
        const tenantFiltro = endpointId === 'tenant-actualizar-global-reglas'
            ? resolveTenantGlobalParaReglasEndpoint(endpointId)
            : '';
        if (endpointId === 'tenant-actualizar-global-reglas') {
            if (!tenantFiltro)
                return;
            const currentRuleId = getFieldValue(endpointId, 'x-regla-id').trim();
            if (currentRuleId) {
                const rule = ruleCatalog[currentRuleId];
                const tid = resolveTenantGlobalIdFromRule(rule);
                if (tid && normTenantIdReglas(tid) === normTenantIdReglas(tenantFiltro))
                    return;
            }
            seleccionarReglaParametrizadaPorTenantActualizar(endpointId, tenantFiltro);
            return;
        }
        if (getFieldValue(endpointId, 'x-regla-id').trim())
            return;
        const firstRule = getReglasFiltradasPorTenant(endpointId)[0];
        if (!firstRule?.id)
            return;
        setFieldValue(endpointId, 'x-regla-id', firstRule.id);
    };
    const toggleCatalogItem = (endpointId: string, key: 'vistas' | 'acciones', id: string, checked: boolean) => {
        if (consultaReglasGlobalesRamaCorporativo(endpointId))
            return;
        if (checked && endpointId === 'perm-usuario-tenant-global') {
            const rule = resolveReglaTechoPermUsuario(endpointId);
            if (rule) {
                const getId = (value: unknown): string => String((value as {
                    _id?: string;
                    iud?: string;
                })?._id || (value as {
                    iud?: string;
                })?.iud || value || '').trim();
                const techoSet = new Set((key === 'vistas'
                    ? (Array.isArray(rule?.recurso) ? rule.recurso : [])
                    : (Array.isArray(rule?.accionesUsu) ? rule.accionesUsu : [])).map((item) => getId(item)).filter(Boolean));
                if (!techoSet.has(id))
                    return;
            }
        }
        if (checked && key === 'vistas') {
            ensureReglaSeleccionadaParaVista(endpointId);
        }
        const current = getCatalogSelection(endpointId);
        // Quitar borra también el id guardado con otro formato (ObjectId vs iud): el check los da por iguales.
        const restantes = current[key].filter((sid) => sid !== id && !idsPermisoRefsCoinciden(sid, id));
        setCatalogSelectionFor(endpointId, { ...current, [key]: checked ? [...restantes, id] : restantes });
    };
    const toggleReglaPoliticaRuntime = (endpointId: string, politicaId: string, checked: boolean) => {
        setReglasPoliticasRuntimeSel((prev) => {
            // Quitar borra también el id guardado con otro formato (el check los da por iguales al mostrarlos).
            const actuales = (prev[endpointId] ?? []).filter((sid) => sid !== politicaId && !idsPermisoRefsCoinciden(sid, politicaId));
            return { ...prev, [endpointId]: checked ? [...actuales, politicaId] : actuales };
        });
    };
    const setDiosReglaTenantsSelFor = (endpointId: string, tenantIds: string[]) => {
        const { tenants: normalized, reducido, dominioComun } = normalizarTenantsSaMismoDominio(tenantIds, dominioPorSaMap);
        if (reducido) {
            toast.warning('Solo puedes elegir varios tenants SuperAdmin si comparten el mismo dominio. Se dejó el último seleccionado.');
        }
        setDiosReglaTenantsSel((prev) => ({ ...prev, [endpointId]: normalized }));
        setFieldValue(endpointId, 'tenantSuperAdmin', normalized[0] || '');
        if (dominioComun) {
            setFieldValue(endpointId, 'dominioTenatGlobales', dominioComun);
        }
        setDiosReglaUsuariosPorTenantSel((prev) => {
            const current = prev[endpointId] ?? {};
            const next: Record<string, string[]> = {};
            for (const id of normalized) {
                if (current[id]?.length)
                    next[id] = current[id];
            }
            return { ...prev, [endpointId]: next };
        });
    };
    const setDiosReglaUsuariosPorTenantFor = (endpointId: string, saId: string, userIds: string[]) => {
        setDiosReglaUsuariosPorTenantSel((prev) => ({
            ...prev,
            [endpointId]: { ...(prev[endpointId] ?? {}), [saId]: userIds },
        }));
    };
    const limpiarActualizarReglasAlCambiarSa = (endpointId: string) => {
        setTenantFilterByEndpoint((prev) => {
            const next = { ...prev };
            delete next[endpointId];
            return next;
        });
        setFieldValue(endpointId, 'x-regla-id', '');
        setFieldValue(endpointId, 'apisDominiosIds', '');
        setDeltaByEndpoint((prev) => {
            const next = { ...prev };
            delete next[endpointId];
            return next;
        });
        setCatalogSelectionFor(endpointId, { vistas: [], acciones: [] });
        setPermisos(endpointId, [{ vistaId: '', accionId: [] }]);
        setReglasPoliticasRuntimeSel((prev) => ({ ...prev, [endpointId]: [] }));
    };
    const seleccionarTodasVistasDesactivar = (endpointId: string, ids: string[]) => {
        setVistasDesactivarSeleccion((prev) => ({ ...prev, [endpointId]: ids }));
    };
    return {
        seleccionarReglaJerarquiaPorSaActualizar, seleccionarReglaParametrizadaPorTenantActualizar,
        ensureReglaSeleccionadaParaVista, toggleCatalogItem, toggleReglaPoliticaRuntime,
        setDiosReglaTenantsSelFor, setDiosReglaUsuariosPorTenantFor, limpiarActualizarReglasAlCambiarSa,
        seleccionarTodasVistasDesactivar,
    };
}

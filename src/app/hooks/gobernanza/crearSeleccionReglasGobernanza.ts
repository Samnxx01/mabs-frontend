import type { Dispatch, SetStateAction } from 'react';
import { idsPermisoRefsCoinciden,isTenantSuperAdminScopeOption,normalizePermisoRefId,type CatalogSelection,type ReglaOption } from "@/app/services/gobernanza/support/parametrosGobernanzaPureHelpers";
import { normalizarTenantsSaMismoDominio } from "@/app/services/gobernanza/support/parametrosGobernanzaRuleCatalog";
import { toast } from "react-toastify";

export function crearSeleccionReglasGobernanza(getContext: () => {
  setCatalogSelection: Dispatch<SetStateAction<Record<string, CatalogSelection>>>;
  actualizarReglasGlobalesSoloLectura: () => boolean;
  findReglaJerarquiaPorSa: (saId: string, catalogOverride?: Record<string, any> | undefined, endpointId?: string | undefined) => ReglaOption | undefined;
  setFieldValue: (endpointId: string, key: string, value: string) => void;
  applyRuleToForm: (endpointId: string, ruleId: string, catalogOverride?: Record<string, any> | undefined) => void;
  saFilterByEndpoint: Record<string, string>;
  tenantGlobalActor: { rol?: string; tenantGlobalId?: string | null; tenantSuperAdminId?: string | null; tenantCorporativoId?: string | null; jwtTienePoliticaHerenciaRutas?: boolean; saJerarquiaTieneCorporativoEnCounters?: boolean; corporativoJerarquiaAutoId?: string | null; corporativoIdsJerarquia?: string[]; tipoTenantAutoId?: string | null; };
  findReglaViewPorTenantGlobal: (tenantId: string, saId?: string | undefined, catalogOverride?: Record<string, any> | undefined) => ReglaOption | undefined;
  resolveTenantGlobalParaReglasEndpoint: (endpointId: string) => string;
  getFieldValue: (endpointId: string, key: string) => string;
  ruleCatalog: Record<string, any>;
  resolveTenantGlobalIdFromRule: (rule: any) => string;
  normTenantIdReglas: (s: string) => string;
  getReglasFiltradasPorTenant: (endpointId: string) => ReglaOption[];
  consultaReglasGlobalesRamaCorporativo: (_endpointId: string) => boolean;
  resolveReglaTechoPermUsuario: (endpointId: string) => Record<string, unknown> | null;
  getCatalogSelection: (endpointId: string) => CatalogSelection;
  setBulkAllMode: Dispatch<SetStateAction<Record<string, boolean>>>;
  setReglasPoliticasRuntimeSel: Dispatch<SetStateAction<Record<string, string[]>>>;
  dominioPorSaMap: Map<string, string>;
  setDiosReglaTenantsSel: Dispatch<SetStateAction<Record<string, string[]>>>;
  setDiosReglaUsuariosPorTenantSel: Dispatch<SetStateAction<Record<string, Record<string, string[]>>>>;
}) {

    const setCatalogSelectionFor = (endpointId: string, next: CatalogSelection) => {
        const { setCatalogSelection } = getContext();
        setCatalogSelection((prev) => ({
            ...prev,
            [endpointId]: {
                vistas: next.vistas.map((id) => normalizePermisoRefId(id)).filter(Boolean),
                acciones: next.acciones.map((id) => normalizePermisoRefId(id)).filter(Boolean),
            },
        }));
    };
    const seleccionarReglaJerarquiaPorSaActualizar = (endpointId: string, saId: string, catalogOverride?: Record<string, any>): void => {
        const { actualizarReglasGlobalesSoloLectura, findReglaJerarquiaPorSa, setFieldValue, applyRuleToForm } = getContext();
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
    const seleccionarReglaParametrizadaPorTenantActualizar = (endpointId: string, tenantId: string, catalogOverride?: Record<string, any>): void => {
        const { setFieldValue, applyRuleToForm, saFilterByEndpoint, tenantGlobalActor, findReglaViewPorTenantGlobal } = getContext();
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
        const { setFieldValue, resolveTenantGlobalParaReglasEndpoint, getFieldValue, ruleCatalog, resolveTenantGlobalIdFromRule, normTenantIdReglas, getReglasFiltradasPorTenant } = getContext();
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
        const { consultaReglasGlobalesRamaCorporativo, resolveReglaTechoPermUsuario, getCatalogSelection } = getContext();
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
    const setBulkAllFor = (endpointId: string, enabled: boolean) => {
        const { setBulkAllMode } = getContext();
        setBulkAllMode((prev) => ({ ...prev, [endpointId]: enabled }));
    };
    const toggleReglaPoliticaRuntime = (endpointId: string, politicaId: string, checked: boolean) => {
        const { setReglasPoliticasRuntimeSel } = getContext();
        setReglasPoliticasRuntimeSel((prev) => {
            // Quitar borra también el id guardado con otro formato (el check los da por iguales al mostrarlos).
            const actuales = (prev[endpointId] ?? []).filter((sid) => sid !== politicaId && !idsPermisoRefsCoinciden(sid, politicaId));
            return { ...prev, [endpointId]: checked ? [...actuales, politicaId] : actuales };
        });
    };
    const setDiosReglaTenantsSelFor = (endpointId: string, tenantIds: string[]) => {
        const { setFieldValue, dominioPorSaMap, setDiosReglaTenantsSel, setDiosReglaUsuariosPorTenantSel } = getContext();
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
        const { setDiosReglaUsuariosPorTenantSel } = getContext();
        setDiosReglaUsuariosPorTenantSel((prev) => ({
            ...prev,
            [endpointId]: { ...(prev[endpointId] ?? {}), [saId]: userIds },
        }));
    };
 return { setCatalogSelectionFor, seleccionarReglaJerarquiaPorSaActualizar, seleccionarReglaParametrizadaPorTenantActualizar, ensureReglaSeleccionadaParaVista, toggleCatalogItem, setBulkAllFor, toggleReglaPoliticaRuntime, setDiosReglaTenantsSelFor, setDiosReglaUsuariosPorTenantFor };
}

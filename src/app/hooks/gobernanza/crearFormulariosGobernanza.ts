/** @module Coordinacion de formularios y selecciones. */
import { valorDominiosDeRegla } from '@/app/services/gobernanza/formulario/dominiosRegla';
import { getPermisosListarUsuTenantLibres, getPermisosListarUsuTenantLibres2, getRegistroJerarquiaUsuarios } from "@/app/services/admin/parametrosGobernanzaService";
import { JERARQUIA_USUARIOS_FETCH_MS } from "@/app/services/gobernanza/support/parametrosGobernanzaConstants";
import { type Accion, alignSelectionToCatalogIds, type CatalogSelection, type ContextOption, type GenericSelectOption, isTenantSuperAdminScopeOption, type PermisoItem, pickArray, resolveContextoIdFromRegla, type Vista } from "@/app/services/gobernanza/support/parametrosGobernanzaPureHelpers";
import { type JerarquiaResponse } from "@/app/services/tenantUsuariosService";
import type { EndpointSpec } from "@/app/types/gobernanza/support/parametrosGobernanzaTypes";
import type { CatalogoReglas, DeltaReglaGobernanza, HerenciaGobernanza, HerenciasAsociadasPorId, InfoSincronizacionHerencia, ReglaGobernanza } from "@/app/services/gobernanza/support/gobernanzaTiposCompartidos";
import { comoLista, leerProp } from "@/app/services/gobernanza/support/objetoAbiertoGobernanza";
import React from "react";
/** Coordinacion de formularios y selecciones. */
export function crearFormulariosGobernanza(getContext: () => {
    endpointExcluyeUsuariosSuperAdminEnTenantGlobal: (endpointId: string) => endpointId is "tenant-actualizar-global-reglas" | "tenant-crear-global-reglas" | "perm-usuario-tenant-global";
    jerarquiaUsuariosRef: React.RefObject<JerarquiaResponse | null>;
    collectUsuariosListaParaTenantGlobal: (jerarquia: unknown, tenantGlobalId: string, opts?: {
        globalesReglas?: boolean;
    }) => {
        id: string;
        label: string;
    }[];
    setUsuariosDisponibles: React.Dispatch<React.SetStateAction<Record<string, {
        id: string;
        label: string;
    }[]>>>;
    setUsuariosDestinoSel: React.Dispatch<React.SetStateAction<Record<string, string[]>>>;
    setLoadingUsuarios: React.Dispatch<React.SetStateAction<Record<string, boolean>>>;
    setCatalogSelectionFor: (endpointId: string, next: CatalogSelection) => void;
    recortarSeleccionAlTechoRegla: (endpointId: string, vistas: string[], acciones: string[]) => CatalogSelection;
    setFieldValue: (endpointId: string, key: string, value: string) => void;
    pintarCatalogoDesdeHerenciaRow: (endpointId: string, h: HerenciaGobernanza) => void;
    resolverReglaParametrizadaParaTenantGlobal: (tgId: string) => string | null;
    pintarCatalogoDesdeReglaId: (endpointId: string, reglaId: string) => void;
    setSuiteSelByEndpoint: React.Dispatch<React.SetStateAction<Record<string, string>>>;
    setHerenciasExistentesPorTG: React.Dispatch<React.SetStateAction<Record<string, HerenciaGobernanza[]>>>;
    herenciasPorUsuario: Record<string, HerenciaGobernanza[]>;
    setLoadingHerenciasPorUsuario: React.Dispatch<React.SetStateAction<Record<string, boolean>>>;
    setHerenciasPorUsuario: React.Dispatch<React.SetStateAction<Record<string, HerenciaGobernanza[]>>>;
    PERM_ADMIN_TENANT_GLOBAL_ACTUALIZAR_IDS: Set<string>;
    setPermisos: (endpointId: string, value: PermisoItem[]) => void;
    setBulkAllFor: (endpointId: string, enabled: boolean) => void;
    setSyncInfoByEndpoint: React.Dispatch<React.SetStateAction<Record<string, InfoSincronizacionHerencia>>>;
    setHerenciaAsociadaOptionsByEndpoint: React.Dispatch<React.SetStateAction<Record<string, GenericSelectOption[]>>>;
    setHerenciaAsociadaDataByEndpoint: React.Dispatch<React.SetStateAction<Record<string, HerenciasAsociadasPorId>>>;
    fetchHerenciasConReglasParaTenant: (endpointId: string, tenantGlobalId: string, opts?: {
        notify?: boolean;
        successToastReglas?: boolean;
        usuarioId?: string;
    }) => void;
    setTenantCorpErrorByEndpoint: React.Dispatch<React.SetStateAction<Record<string, string>>>;
    fetchTenantCorporativosByGlobal: (endpointId: string, tenantGlobalId: string) => Promise<void>;
    ruleCatalog: CatalogoReglas;
    setRuleCatalog: React.Dispatch<React.SetStateAction<CatalogoReglas>>;
    contextos: ContextOption[];
    buildCatalogSelectionFromReglaGlobal: (rule: unknown) => CatalogSelection;
    getPermisosCatalog: (endpointId: string, ruleIdOverride?: string, deltaOverride?: DeltaReglaGobernanza) => {
        vistasCatalogo: Vista[];
        accionesCatalogo: Accion[];
    };
    setReglasPoliticasRuntimeSel: React.Dispatch<React.SetStateAction<Record<string, string[]>>>;
    parsePoliticasRuntimeIdsFromRule: (rule: Record<string, unknown> | null | undefined) => string[];
    cargarPoliticasRuntimeParaReglaActualizar: (endpointId: string, rule: ReglaGobernanza) => void;
    setDeltaByEndpoint: React.Dispatch<React.SetStateAction<Record<string, DeltaReglaGobernanza>>>;
    loadDeltaForRule: (endpointId: string, ruleId: string) => Promise<void>;
    setVistasDesactivarSeleccion: React.Dispatch<React.SetStateAction<Record<string, string[]>>>;
    setResult: React.Dispatch<React.SetStateAction<Record<string, string>>>;
    setResultData: React.Dispatch<React.SetStateAction<Record<string, unknown>>>;
    setDiosReglaAccionesSeleccion: React.Dispatch<React.SetStateAction<Record<string, string[]>>>;
    setDiosReglaRecursosSeleccion: React.Dispatch<React.SetStateAction<Record<string, string[]>>>;
    setDiosReglaTenantsSel: React.Dispatch<React.SetStateAction<Record<string, string[]>>>;
    setDiosReglaUsuariosPorTenantSel: React.Dispatch<React.SetStateAction<Record<string, Record<string, string[]>>>>;
}) {
    const cargarUsuariosParaEndpoint = (...args: Parameters<((endpointId: string, tenantGlobalId: string) => Promise<{
        id: string;
        label: string;
    }[]>)>) => {
        const { endpointExcluyeUsuariosSuperAdminEnTenantGlobal, jerarquiaUsuariosRef, collectUsuariosListaParaTenantGlobal, setUsuariosDisponibles, setUsuariosDestinoSel, setLoadingUsuarios } = getContext();
        const ejecutar = async (endpointId: string, tenantGlobalId: string) => {
            const tgId = String(tenantGlobalId || '').trim();
            const globalesReglas = endpointExcluyeUsuariosSuperAdminEnTenantGlobal(endpointId);
            const snapPrev = jerarquiaUsuariosRef.current;
            if (snapPrev) {
                const listaSync = collectUsuariosListaParaTenantGlobal(snapPrev, tgId, { globalesReglas });
                setUsuariosDisponibles((prev) => ({ ...prev, [endpointId]: listaSync }));
                setUsuariosDestinoSel((prev) => ({
                    ...prev,
                    [endpointId]: (prev[endpointId] || []).filter((idSel) => listaSync.some((u) => u.id === idSel)),
                }));
            }
            const debeSpinner = !snapPrev;
            if (debeSpinner) {
                setLoadingUsuarios((prev) => ({ ...prev, [endpointId]: true }));
            }
            const controller = new AbortController();
            const timer = window.setTimeout(() => controller.abort(), JERARQUIA_USUARIOS_FETCH_MS);
            const limpiarTimer = () => {
                window.clearTimeout(timer);
            };
            try {
                const jerarquia: JerarquiaResponse = await getRegistroJerarquiaUsuarios(controller);
                limpiarTimer();
                jerarquiaUsuariosRef.current = jerarquia;
                const unicos = collectUsuariosListaParaTenantGlobal(jerarquia, tgId, { globalesReglas });
                setUsuariosDisponibles((prev) => ({ ...prev, [endpointId]: unicos }));
                setUsuariosDestinoSel((prev) => ({
                    ...prev,
                    [endpointId]: (prev[endpointId] || []).filter((idSel) => unicos.some((u) => u.id === idSel)),
                }));
                return unicos;
            }
            catch {
                limpiarTimer();
                if (!jerarquiaUsuariosRef.current) {
                    setUsuariosDisponibles((prev) => ({ ...prev, [endpointId]: [] }));
                }
                return snapPrev
                    ? collectUsuariosListaParaTenantGlobal(snapPrev, tgId, { globalesReglas })
                    : [];
            }
            finally {
                if (debeSpinner) {
                    setLoadingUsuarios((prev) => ({ ...prev, [endpointId]: false }));
                }
            }
        };
        return ejecutar(...args);
    };
    const aplicarHeredaYCatalogoPermUsuario = (...args: Parameters<((endpointId: string, tgId: string, herenciasTg: HerenciaGobernanza[], usuariosIds: string[]) => void)>) => {
        const { setCatalogSelectionFor, recortarSeleccionAlTechoRegla, setFieldValue, pintarCatalogoDesdeHerenciaRow, resolverReglaParametrizadaParaTenantGlobal, pintarCatalogoDesdeReglaId } = getContext();
        const ejecutar = (endpointId: string, tgId: string, herenciasTg: HerenciaGobernanza[], usuariosIds: string[]) => {
            const usuariosSet = new Set(usuariosIds.map((id) => String(id).trim()).filter(Boolean));
            const herenciasUsu = herenciasTg.filter((h) => {
                const hTg = String(leerProp(h, 'tenantGlobal', '_id') || h?.tenantGlobal || '').trim();
                const uId = String(leerProp(h, 'usuarioId', '_id') || h?.usuarioId || '').trim();
                return hTg === tgId && usuariosSet.has(uId);
            });
            if (herenciasUsu.length) {
                const vistasSet = new Set<string>();
                const accionesSet = new Set<string>();
                herenciasUsu.forEach((h) => {
                    comoLista(h?.vistas).forEach((v) => {
                        const id = String(leerProp(v, '_id') || leerProp(v, 'iud') || v || '').trim();
                        if (id)
                            vistasSet.add(id);
                    });
                    comoLista(h?.acciones).forEach((a) => {
                        const id = String(leerProp(a, '_id') || leerProp(a, 'iud') || a || '').trim();
                        if (id)
                            accionesSet.add(id);
                    });
                });
                setCatalogSelectionFor(endpointId, recortarSeleccionAlTechoRegla(endpointId, Array.from(vistasSet), Array.from(accionesSet)));
                const herenciaIds = [...new Set(herenciasUsu.map((h) => String(h?.iud || h?._id || '').trim()).filter(Boolean))];
                if (herenciaIds.length === 1) {
                    setFieldValue(endpointId, 'heredaGlobal', herenciaIds[0]);
                }
                return;
            }
            const herenciaDirecta = herenciasTg.filter((h) => {
                const hTg = String(leerProp(h, 'tenantGlobal', '_id') || h?.tenantGlobal || '').trim();
                const tieneVistas = comoLista(h?.vistas).length > 0;
                const tieneAcciones = comoLista(h?.acciones).length > 0;
                const esDirecta = !String(leerProp(h, 'heredaGlobal', '_id') || h?.heredaGlobal || '').trim();
                return hTg === tgId && tieneVistas && tieneAcciones && esDirecta;
            });
            if (herenciaDirecta.length) {
                const hId = String(herenciaDirecta[0]?.iud || herenciaDirecta[0]?._id || '').trim();
                if (hId) {
                    setFieldValue(endpointId, 'heredaGlobal', hId);
                    pintarCatalogoDesdeHerenciaRow(endpointId, herenciaDirecta[0]);
                }
                return;
            }
            const reglaId = resolverReglaParametrizadaParaTenantGlobal(tgId);
            if (reglaId) {
                setFieldValue(endpointId, 'heredaGlobal', reglaId);
                setFieldValue(endpointId, 'reglaGlobalFallback', reglaId);
                pintarCatalogoDesdeReglaId(endpointId, reglaId);
                return;
            }
            setFieldValue(endpointId, 'heredaGlobal', '');
            setCatalogSelectionFor(endpointId, { vistas: [], acciones: [] });
        };
        return ejecutar(...args);
    };
    const sincronizarContextoTenantGlobalPermUsuario = (...args: Parameters<((endpointId: string, tgId: string) => Promise<void>)>) => {
        const { setFieldValue, setSuiteSelByEndpoint, setCatalogSelectionFor, setUsuariosDestinoSel } = getContext();
        const ejecutar = async (endpointId: string, tgId: string) => {
            const tg = String(tgId || '').trim();
            if (!tg)
                return;
            setFieldValue(endpointId, 'tenantGlobalScope', tg);
            setFieldValue(endpointId, 'heredaGlobal', '');
            setFieldValue(endpointId, 'reglaGlobalFallback', '');
            setSuiteSelByEndpoint((prev) => ({ ...prev, [endpointId]: '' }));
            setCatalogSelectionFor(endpointId, { vistas: [], acciones: [] });
            const usuariosLista = await cargarUsuariosParaEndpoint(endpointId, tg);
            const usuariosIds = (usuariosLista || []).map((u) => u.id).filter(Boolean);
            setUsuariosDestinoSel((prev) => ({ ...prev, [endpointId]: usuariosIds }));
            await Promise.all(usuariosIds.map((uid) => cargarHerenciasPorUsuario(uid)));
            const herenciasTg = await cargarHerenciasExistentesTG(tg);
            aplicarHeredaYCatalogoPermUsuario(endpointId, tg, herenciasTg, usuariosIds);
        };
        return ejecutar(...args);
    };
    const cargarHerenciasExistentesTG = (...args: Parameters<((tgIdRaw: string) => Promise<HerenciaGobernanza[]>)>) => {
        const { setHerenciasExistentesPorTG } = getContext();
        const ejecutar = async (tgIdRaw: string): Promise<HerenciaGobernanza[]> => {
            // Defensa: si llega un objeto de tenant se usa su id (antes viajaba como "[object Object]").
            const tgId = typeof tgIdRaw === 'object' && tgIdRaw !== null
                ? String((tgIdRaw as Record<string, unknown>).iud ?? (tgIdRaw as Record<string, unknown>).id ?? (tgIdRaw as Record<string, unknown>)._id ?? '')
                : String(tgIdRaw ?? '');
            if (!tgId || tgId === '[object Object]')
                return [];
            try {
                const res: Record<string, unknown> = await getPermisosListarUsuTenantLibres(tgId);
                const lista = (Array.isArray(res?.data) ? res.data : pickArray(res, ['herencias', 'items'])) as HerenciaGobernanza[];
                setHerenciasExistentesPorTG((prev) => ({ ...prev, [tgId]: lista }));
                return lista;
            }
            catch {
                setHerenciasExistentesPorTG((prev) => ({ ...prev, [tgId]: [] }));
                return [];
            }
        };
        return ejecutar(...args);
    };
    const cargarHerenciasPorUsuario = (...args: Parameters<((usuarioId: string) => Promise<void>)>) => {
        const { herenciasPorUsuario, setLoadingHerenciasPorUsuario, setHerenciasPorUsuario } = getContext();
        const ejecutar = async (usuarioId: string) => {
            if (!usuarioId || herenciasPorUsuario[usuarioId] !== undefined)
                return;
            setLoadingHerenciasPorUsuario((prev) => ({ ...prev, [usuarioId]: true }));
            try {
                const res: Record<string, unknown> = await getPermisosListarUsuTenantLibres2(usuarioId);
                const lista = (Array.isArray(res?.data) ? res.data : []) as HerenciaGobernanza[];
                setHerenciasPorUsuario((prev) => ({ ...prev, [usuarioId]: lista }));
            }
            catch {
                setHerenciasPorUsuario((prev) => ({ ...prev, [usuarioId]: [] }));
            }
            finally {
                setLoadingHerenciasPorUsuario((prev) => ({ ...prev, [usuarioId]: false }));
            }
        };
        return ejecutar(...args);
    };
    const applyPermAdminTenantGlobalSelection = (...args: Parameters<((endpointId: string, fieldName: string, nextValue: string) => void)>) => {
        const { setFieldValue, PERM_ADMIN_TENANT_GLOBAL_ACTUALIZAR_IDS, setPermisos, setCatalogSelectionFor, setBulkAllFor, setSyncInfoByEndpoint, setHerenciaAsociadaOptionsByEndpoint, setHerenciaAsociadaDataByEndpoint, fetchHerenciasConReglasParaTenant, setTenantCorpErrorByEndpoint, fetchTenantCorporativosByGlobal } = getContext();
        const ejecutar = (endpointId: string, fieldName: string, nextValue: string) => {
            setFieldValue(endpointId, fieldName, nextValue);
            if (endpointId === 'perm-admin-tenant-global' || PERM_ADMIN_TENANT_GLOBAL_ACTUALIZAR_IDS.has(endpointId)) {
                setPermisos(endpointId, [{ vistaId: '', accionId: [] }]);
                setCatalogSelectionFor(endpointId, { vistas: [], acciones: [] });
                setBulkAllFor(endpointId, false);
                setSyncInfoByEndpoint((prev) => ({ ...prev, [endpointId]: null }));
                setHerenciaAsociadaOptionsByEndpoint((prev) => ({ ...prev, [endpointId]: [] }));
                setHerenciaAsociadaDataByEndpoint((prev) => ({ ...prev, [endpointId]: {} }));
                setFieldValue(endpointId, 'herenciaAsociada', '');
                if (nextValue) {
                    fetchHerenciasConReglasParaTenant(endpointId, nextValue, {
                        notify: true,
                        successToastReglas: endpointId === 'perm-admin-tenant-global',
                    });
                }
                setTenantCorpErrorByEndpoint((prev) => ({ ...prev, [endpointId]: '' }));
                if (endpointId === 'perm-admin-tenant-global' && nextValue) {
                    setFieldValue(endpointId, 'tenantCorporativo', '');
                    if (!isTenantSuperAdminScopeOption(nextValue)) {
                        void fetchTenantCorporativosByGlobal(endpointId, nextValue);
                    }
                }
            }
        };
        return ejecutar(...args);
    };
    const applyRuleToForm = (...args: Parameters<((endpointId: string, ruleId: string, catalogOverride?: CatalogoReglas) => void)>) => {
        const { ruleCatalog, setRuleCatalog, contextos, setFieldValue, buildCatalogSelectionFromReglaGlobal, getPermisosCatalog, setCatalogSelectionFor, setReglasPoliticasRuntimeSel, parsePoliticasRuntimeIdsFromRule, cargarPoliticasRuntimeParaReglaActualizar, setDeltaByEndpoint, loadDeltaForRule, setBulkAllFor, setPermisos } = getContext();
        const ejecutar = (endpointId: string, ruleId: string, catalogOverride?: CatalogoReglas) => {
            const catalog = catalogOverride ? { ...ruleCatalog, ...catalogOverride } : ruleCatalog;
            const rule = catalog[ruleId];
            if (!rule)
                return;
            if (endpointId === 'tenant-actualizar-global-reglas') {
                setFieldValue(endpointId, 'apisDominiosIds', valorDominiosDeRegla(rule));
                if (catalogOverride) {
                    setRuleCatalog((prev) => ({ ...prev, ...catalogOverride }));
                }
                const ctxId = resolveContextoIdFromRegla(rule, contextos);
                if (ctxId)
                    setFieldValue(endpointId, 'contextoDefi', ctxId);
                const rawSel = buildCatalogSelectionFromReglaGlobal(rule);
                const { vistasCatalogo, accionesCatalogo } = getPermisosCatalog(endpointId, ruleId);
                setCatalogSelectionFor(endpointId, alignSelectionToCatalogIds(rawSel, vistasCatalogo, accionesCatalogo));
                setReglasPoliticasRuntimeSel((prev) => ({
                    ...prev,
                    [endpointId]: parsePoliticasRuntimeIdsFromRule(rule),
                }));
                cargarPoliticasRuntimeParaReglaActualizar(endpointId, rule);
                setDeltaByEndpoint((prev) => { const next = { ...prev }; delete next[endpointId]; return next; });
                loadDeltaForRule(endpointId, ruleId);
                return;
            }
            if (endpointId === 'tenant-crear-global-reglas') {
                setCatalogSelectionFor(endpointId, buildCatalogSelectionFromReglaGlobal(rule));
                setBulkAllFor(endpointId, false);
                setReglasPoliticasRuntimeSel((prev) => ({
                    ...prev,
                    [endpointId]: parsePoliticasRuntimeIdsFromRule(rule),
                }));
                cargarPoliticasRuntimeParaReglaActualizar(endpointId, rule);
            }
            const ctxArr = comoLista(rule?.contextoDefi);
            const ctxId = String(leerProp(ctxArr[0], '_id') || ctxArr[0] || '').trim();
            if (ctxId)
                setFieldValue(endpointId, 'contextoDefi', ctxId);
            const recursos = comoLista(rule?.recurso);
            const accionesIdsGlobal = comoLista(rule?.accionesUsu)
                .map((a) => String(leerProp(a, '_id') || a || '').trim())
                .filter(Boolean);
            const accionesPorVista = new Map<string, string[]>();
            const permisosDetalle = comoLista(rule?.permisos);
            permisosDetalle.forEach((p) => {
                const vistaId = String(leerProp(p, 'vistaId', '_id') || leerProp(p, 'vistaId') || '').trim();
                const accionIds = comoLista(leerProp(p, 'accionId'))
                    .map((a) => String(leerProp(a, '_id') || a || '').trim())
                    .filter(Boolean);
                if (vistaId && accionIds.length)
                    accionesPorVista.set(vistaId, accionIds);
            });
            const nextPermisos: PermisoItem[] = recursos
                .map((recurso) => {
                const vistaId = String(leerProp(recurso, '_id') || recurso || '').trim();
                if (!vistaId)
                    return null;
                const accionesVista = accionesPorVista.get(vistaId) || accionesIdsGlobal;
                return {
                    vistaId,
                    accionId: accionesVista
                };
            })
                .filter(Boolean) as PermisoItem[];
            if (nextPermisos.length) {
                setPermisos(endpointId, nextPermisos);
            }
        };
        return ejecutar(...args);
    };
    const clearEndpointModalForm = (...args: Parameters<((endpoint: EndpointSpec) => void)>) => {
        const { setFieldValue, setPermisos, setCatalogSelectionFor, setBulkAllFor, setHerenciaAsociadaOptionsByEndpoint, setHerenciaAsociadaDataByEndpoint, setVistasDesactivarSeleccion, setResult, setResultData, setDiosReglaAccionesSeleccion, setDiosReglaRecursosSeleccion, setDiosReglaTenantsSel, setDiosReglaUsuariosPorTenantSel, setReglasPoliticasRuntimeSel } = getContext();
        const ejecutar = (endpoint: EndpointSpec) => {
            endpoint.fields.forEach((field) => {
                setFieldValue(endpoint.id, field.name, '');
            });
            setPermisos(endpoint.id, [{ vistaId: '', accionId: [] }]);
            setCatalogSelectionFor(endpoint.id, { vistas: [], acciones: [] });
            setBulkAllFor(endpoint.id, false);
            if (endpoint.id === 'perm-admin-tenant-global-desactivar' || endpoint.id === 'perm-admin-tenant-global-eliminar') {
                setFieldValue(endpoint.id, 'tenantGlobal', '');
                setFieldValue(endpoint.id, 'herenciaAsociada', '');
                setFieldValue(endpoint.id, 'tenantCorporativo', '');
                setFieldValue(endpoint.id, 'vistaObjetivoId', '');
                setHerenciaAsociadaOptionsByEndpoint((prev) => ({ ...prev, [endpoint.id]: [] }));
                setHerenciaAsociadaDataByEndpoint((prev) => ({ ...prev, [endpoint.id]: {} }));
                setVistasDesactivarSeleccion((prev) => {
                    const next = { ...prev };
                    delete next[endpoint.id];
                    return next;
                });
            }
            setResult((prev) => ({ ...prev, [endpoint.id]: '' }));
            setResultData((prev) => ({ ...prev, [endpoint.id]: null }));
            if (endpoint.id === 'tenant-crear-dios-reglas' || endpoint.id === 'tenant-actualizar-dios-reglas') {
                setDiosReglaAccionesSeleccion((prev) => {
                    const next = { ...prev };
                    delete next[endpoint.id];
                    return next;
                });
                setDiosReglaRecursosSeleccion((prev) => {
                    const next = { ...prev };
                    delete next[endpoint.id];
                    return next;
                });
                setDiosReglaTenantsSel((prev) => {
                    const next = { ...prev };
                    delete next[endpoint.id];
                    return next;
                });
                setDiosReglaUsuariosPorTenantSel((prev) => {
                    const next = { ...prev };
                    delete next[endpoint.id];
                    return next;
                });
                setReglasPoliticasRuntimeSel((prev) => {
                    const next = { ...prev };
                    delete next[endpoint.id];
                    return next;
                });
            }
        };
        return ejecutar(...args);
    };
    return { cargarUsuariosParaEndpoint, aplicarHeredaYCatalogoPermUsuario, sincronizarContextoTenantGlobalPermUsuario, cargarHerenciasExistentesTG, cargarHerenciasPorUsuario, applyPermAdminTenantGlobalSelection, applyRuleToForm, clearEndpointModalForm };
}

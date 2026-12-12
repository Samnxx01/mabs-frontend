import type { GobernanzaMenuSnapshot } from '@/app/types/gobernanza/GobernanzaMenuSnapshot';
/** @module Efectos de Reglas de gobernanza. */
import { type DiosRecursoRow } from "@/app/services/gobernanza/support/diosReglaRecursosJerarquia";
import { resolveReglaLegacyId, resolveReglaPublicId } from "@/app/services/gobernanza/support/gobernanzaReglaEntityId";
import { fetchReglasTenantCached, invalidarReglasCache } from "@/app/services/gobernanza/support/parametrosGobernanzaHydrate";
import { collectFormularioLikeNodes, findReglaPlataformaPorSuperAdmin, idsPermisoRefsCoinciden, isTenantSuperAdminScopeOption, pickArray, toMongoIdQueryParam, type Accion, type CatalogSelection, type NodoRuta, type ReglaOption, type TenantGlobal, type Vista } from "@/app/services/gobernanza/support/parametrosGobernanzaPureHelpers";
import { resolveDominioTenatPorSa } from "@/app/services/gobernanza/support/parametrosGobernanzaRuleCatalog";
import { fetchPoliticasRuntimeCatalogo, type PoliticaRuntime } from "@/app/services/politicasRuntimeService";
import type { CatalogoReglas, ReglaGobernanza } from "@/app/services/gobernanza/support/gobernanzaTiposCompartidos";
import type { EndpointSpec } from "@/app/types/gobernanza/support/parametrosGobernanzaTypes";
import React from "react";
import { useEfectoDependenciasExternas } from "./useEfectoDependenciasExternas";
import { toast } from "react-toastify";
/** Efecto de PoliticasRuntime: conserva dependencias y limpieza. */
export function useGobernanzaPoliticasRuntimeEffect(getContext: () => {
    resolveActiveReglasEndpointId: () => string | null;
    getFieldValue: (endpointId: string, key: string) => string;
    ruleCatalog: CatalogoReglas;
    setPoliticasRuntimeCatalog: React.Dispatch<React.SetStateAction<PoliticaRuntime[]>>;
    parsePoliticasRuntimeIdsFromRule: (rule: Record<string, unknown> | null | undefined) => string[];
    setReglasPoliticasRuntimeSel: React.Dispatch<React.SetStateAction<Record<string, string[]>>>;
}, dependencies: React.DependencyList | undefined) {
    useEfectoDependenciasExternas(() => {
        const { resolveActiveReglasEndpointId, getFieldValue, ruleCatalog, setPoliticasRuntimeCatalog, parsePoliticasRuntimeIdsFromRule, setReglasPoliticasRuntimeSel } = getContext();
        const efecto = () => {
            const epSource = resolveActiveReglasEndpointId();
            if (!epSource)
                return;
            const reglasEndpoints = new Set([
                'tenant-crear-global-reglas',
                'tenant-actualizar-global-reglas',
                'tenant-crear-dios-reglas',
                'tenant-actualizar-dios-reglas',
            ]);
            if (!reglasEndpoints.has(epSource))
                return;
            // En creación TG el catálogo se resuelve exclusivamente desde la regla del padre.
            if (epSource === 'tenant-crear-global-reglas')
                return;
            let ruleActualizar: ReglaGobernanza | null = null;
            if (epSource === 'tenant-actualizar-global-reglas') {
                const ruleId = getFieldValue(epSource, 'x-regla-id').trim();
                ruleActualizar = ruleId ? ruleCatalog[ruleId] : null;
            }
            void fetchPoliticasRuntimeCatalogo({})
                .then((rows) => {
                setPoliticasRuntimeCatalog(rows);
                if (epSource === 'tenant-actualizar-global-reglas' && ruleActualizar) {
                    const ids = parsePoliticasRuntimeIdsFromRule(ruleActualizar);
                    if (ids.length) {
                        setReglasPoliticasRuntimeSel((prev) => ({ ...prev, [epSource]: ids }));
                    }
                }
            })
                .catch(() => setPoliticasRuntimeCatalog([]));
        };
        return efecto();
    }, dependencies);
}
/** Efecto de ReglaPadreCrear: conserva dependencias y limpieza. */
export function useGobernanzaReglaPadreCrearEffect(getContext: () => {
    resolveActiveReglasEndpointId: () => string | null;
    formData: Record<string, Record<string, string>>;
    setCrearReglasJerarquiaSyncing: React.Dispatch<React.SetStateAction<boolean>>;
    tenantGlobales: TenantGlobal[];
    tenantGlobalActor: {
        rol?: string;
        tenantGlobalId?: string | null;
        tenantSuperAdminId?: string | null;
        tenantCorporativoId?: string | null;
        jwtTienePoliticaHerenciaRutas?: boolean;
        saJerarquiaTieneCorporativoEnCounters?: boolean;
        corporativoJerarquiaAutoId?: string | null;
        corporativoIdsJerarquia?: string[];
        tipoTenantAutoId?: string | null;
    };
    permiteReglaDiosEnActualizarReglasGlobales: (_saId?: string) => boolean;
    setRuleCatalog: React.Dispatch<React.SetStateAction<CatalogoReglas>>;
}, dependencies: React.DependencyList | undefined) {
    useEfectoDependenciasExternas(() => {
        const { resolveActiveReglasEndpointId, formData, setCrearReglasJerarquiaSyncing, tenantGlobales, tenantGlobalActor, permiteReglaDiosEnActualizarReglasGlobales, setRuleCatalog } = getContext();
        const efecto = () => {
            const ep = resolveActiveReglasEndpointId();
            if (ep !== 'tenant-crear-global-reglas')
                return;
            const tenantGlobalId = String((formData[ep] || {}).tenantGlobal ?? '').trim();
            if (!tenantGlobalId || isTenantSuperAdminScopeOption(tenantGlobalId)) {
                setCrearReglasJerarquiaSyncing(false);
                return;
            }
            const tenantDestino = tenantGlobales.find((tenant) => String(tenant.id) === tenantGlobalId);
            if (!tenantDestino) {
                setCrearReglasJerarquiaSyncing(false);
                return;
            }
            const tenantPadreId = String(tenantDestino?.tenantGlobalAdmin || '').trim();
            const tenantSuperAdminId = String(tenantDestino?.tenantSuperAdmin || tenantGlobalActor?.tenantSuperAdminId || '').trim();
            const puedeUsarReglaDiosRaiz = !tenantPadreId && permiteReglaDiosEnActualizarReglasGlobales(tenantSuperAdminId);
            const reglasParams: {
                tenantSuperTenant?: string;
                tenantGlobal?: string;
            } | null = tenantPadreId
                ? { tenantGlobal: toMongoIdQueryParam(tenantPadreId) }
                : puedeUsarReglaDiosRaiz && tenantSuperAdminId
                    ? { tenantSuperTenant: toMongoIdQueryParam(tenantSuperAdminId) }
                    : null;
            if (!reglasParams) {
                setCrearReglasJerarquiaSyncing(false);
                return;
            }
            let cancelled = false;
            setCrearReglasJerarquiaSyncing(true);
            void (async () => {
                try {
                    invalidarReglasCache();
                    const response: unknown = await fetchReglasTenantCached(reglasParams);
                    const rows = pickArray(response, ['data', 'reglas', 'items']);
                    if (cancelled)
                        return;
                    const rulesMap: CatalogoReglas = {};
                    rows.forEach((rule) => {
                        const publicId = resolveReglaPublicId(rule);
                        const rawId = resolveReglaLegacyId(rule);
                        if (publicId)
                            rulesMap[publicId] = rule;
                        if (rawId && rawId !== publicId)
                            rulesMap[rawId] = rule;
                    });
                    setRuleCatalog((prev) => ({ ...prev, ...rulesMap }));
                    if (!rows.length) {
                        toast.warning(tenantPadreId
                            ? 'El tenant padre asociado no tiene reglas activas para parametrizar permisos.'
                            : 'El DIOS raíz no tiene una regla de plataforma activa para parametrizar permisos.');
                    }
                }
                catch (error: unknown) {
                    if (!cancelled) {
                        toast.error(String((error as Error | undefined)?.message || 'No se pudo sincronizar la regla del tenant padre.'));
                    }
                }
                finally {
                    if (!cancelled)
                        setCrearReglasJerarquiaSyncing(false);
                }
            })();
            return () => {
                cancelled = true;
            };
        };
        return efecto();
    }, dependencies);
}
/** Efecto de HerenciaReglaCrear: conserva dependencias y limpieza. */
export function useGobernanzaHerenciaReglaCrearEffect(getContext: () => {
    resolveActiveReglasEndpointId: () => string | null;
    formData: Record<string, Record<string, string>>;
    setPoliticasRuntimeCatalog: React.Dispatch<React.SetStateAction<PoliticaRuntime[]>>;
    setReglasPoliticasRuntimeSel: React.Dispatch<React.SetStateAction<Record<string, string[]>>>;
    tenantGlobales: TenantGlobal[];
    tenantGlobalActor: {
        rol?: string;
        tenantGlobalId?: string | null;
        tenantSuperAdminId?: string | null;
        tenantCorporativoId?: string | null;
        jwtTienePoliticaHerenciaRutas?: boolean;
        saJerarquiaTieneCorporativoEnCounters?: boolean;
        corporativoJerarquiaAutoId?: string | null;
        corporativoIdsJerarquia?: string[];
        tipoTenantAutoId?: string | null;
    };
    ruleCatalog: CatalogoReglas;
    resolveTenantGlobalIdFromRule: (rule: Record<string, unknown>) => string;
    parsePoliticasRuntimeIdsFromRule: (rule: Record<string, unknown> | null | undefined) => string[];
    politicaRuntimeId: (politica: PoliticaRuntime) => string;
}, dependencies: React.DependencyList | undefined) {
    useEfectoDependenciasExternas(() => {
        const { resolveActiveReglasEndpointId, formData, setPoliticasRuntimeCatalog, setReglasPoliticasRuntimeSel, tenantGlobales, tenantGlobalActor, ruleCatalog, resolveTenantGlobalIdFromRule, parsePoliticasRuntimeIdsFromRule, politicaRuntimeId } = getContext();
        const efecto = () => {
            const ep = resolveActiveReglasEndpointId();
            if (ep !== 'tenant-crear-global-reglas')
                return;
            const tenantGlobalId = String((formData[ep] || {}).tenantGlobal ?? '').trim();
            if (!tenantGlobalId || isTenantSuperAdminScopeOption(tenantGlobalId)) {
                setPoliticasRuntimeCatalog([]);
                setReglasPoliticasRuntimeSel((prev) => ({ ...prev, [ep]: [] }));
                return;
            }
            const tenantDestino = tenantGlobales.find((tenant) => String(tenant.id) === tenantGlobalId);
            const tenantPadreId = String(tenantDestino?.tenantGlobalAdmin || '').trim();
            const tenantSuperAdminId = String(tenantDestino?.tenantSuperAdmin || tenantGlobalActor?.tenantSuperAdminId || '').trim();
            const reglasPadre = tenantPadreId
                ? Object.values(ruleCatalog).filter((rule) => resolveTenantGlobalIdFromRule(rule) === tenantPadreId)
                : [findReglaPlataformaPorSuperAdmin(ruleCatalog, tenantSuperAdminId)].filter(Boolean);
            const politicasPermitidas = new Set(reglasPadre.flatMap((rule) => parsePoliticasRuntimeIdsFromRule(rule)));
            if (!politicasPermitidas.size) {
                setPoliticasRuntimeCatalog([]);
                setReglasPoliticasRuntimeSel((prev) => ({ ...prev, [ep]: [] }));
                return;
            }
            let cancelled = false;
            void fetchPoliticasRuntimeCatalogo({})
                .then((rows) => {
                if (cancelled)
                    return;
                const filtradas = rows.filter((row) => politicasPermitidas.has(politicaRuntimeId(row)));
                const idsDisponibles = new Set(filtradas.map((row) => politicaRuntimeId(row)).filter(Boolean));
                setPoliticasRuntimeCatalog(filtradas);
                setReglasPoliticasRuntimeSel((prev) => ({
                    ...prev,
                    [ep]: (prev[ep] || []).filter((id) => idsDisponibles.has(id)),
                }));
            })
                .catch(() => {
                if (!cancelled) {
                    setPoliticasRuntimeCatalog([]);
                    setReglasPoliticasRuntimeSel((prev) => ({ ...prev, [ep]: [] }));
                }
            });
            return () => {
                cancelled = true;
            };
        };
        return efecto();
    }, dependencies);
}
/** Efecto de PreseleccionReglaEndpoint: conserva dependencias y limpieza. */
export function useGobernanzaPreseleccionReglaEndpointEffect(getContext: () => {
    endpointModal: EndpointSpec | null;
    useModuloInlineFlow: boolean;
    inlineModuloMenu: GobernanzaMenuSnapshot;
    tenantGlobalActor: {
        rol?: string;
        tenantGlobalId?: string | null;
        tenantSuperAdminId?: string | null;
        tenantCorporativoId?: string | null;
        jwtTienePoliticaHerenciaRutas?: boolean;
        saJerarquiaTieneCorporativoEnCounters?: boolean;
        corporativoJerarquiaAutoId?: string | null;
        corporativoIdsJerarquia?: string[];
        tipoTenantAutoId?: string | null;
    };
    getDiosReglaTenantsSel: (endpointId: string) => string[];
    getFieldValue: (endpointId: string, key: string) => string;
    ruleCatalog: CatalogoReglas;
    setReglasPoliticasRuntimeSel: React.Dispatch<React.SetStateAction<Record<string, string[]>>>;
    parsePoliticasRuntimeIdsFromRule: (rule: Record<string, unknown> | null | undefined) => string[];
}, dependencies: React.DependencyList | undefined) {
    useEfectoDependenciasExternas(() => {
        const { endpointModal, useModuloInlineFlow, inlineModuloMenu, tenantGlobalActor, getDiosReglaTenantsSel, getFieldValue, ruleCatalog, setReglasPoliticasRuntimeSel, parsePoliticasRuntimeIdsFromRule } = getContext();
        const efecto = () => {
            const ep = endpointModal?.id ?? (useModuloInlineFlow ? inlineModuloMenu.activeEndpoint?.id : null);
            if (!ep)
                return;
            if (ep !== 'tenant-crear-dios-reglas' && ep !== 'tenant-actualizar-dios-reglas')
                return;
            const jwtSa = String(tenantGlobalActor?.tenantSuperAdminId || '').trim();
            const selectedSa = getDiosReglaTenantsSel(ep)[0] || getFieldValue(ep, 'tenantSuperAdmin').trim() || jwtSa;
            if (!selectedSa)
                return;
            const regla = findReglaPlataformaPorSuperAdmin(ruleCatalog, selectedSa);
            if (!regla)
                return;
            setReglasPoliticasRuntimeSel((prev) => {
                if (prev[ep]?.length)
                    return prev;
                const ids = parsePoliticasRuntimeIdsFromRule(regla);
                if (!ids.length)
                    return prev;
                return { ...prev, [ep]: ids };
            });
        };
        return efecto();
    }, dependencies);
}
/** Efecto de ScopeActualizarReglas: conserva dependencias y limpieza. */
export function useGobernanzaScopeActualizarReglasEffect(getContext: () => {
    resolveActiveReglasEndpointId: () => string | null;
    tenantGlobalActor: {
        rol?: string;
        tenantGlobalId?: string | null;
        tenantSuperAdminId?: string | null;
        tenantCorporativoId?: string | null;
        jwtTienePoliticaHerenciaRutas?: boolean;
        saJerarquiaTieneCorporativoEnCounters?: boolean;
        corporativoJerarquiaAutoId?: string | null;
        corporativoIdsJerarquia?: string[];
        tipoTenantAutoId?: string | null;
    };
    saFilterByEndpoint: Record<string, string>;
    resolveSaIdCanonicoParaReglas: (saId: string) => string;
    setSaFilterByEndpoint: React.Dispatch<React.SetStateAction<Record<string, string>>>;
}, dependencies: React.DependencyList | undefined) {
    useEfectoDependenciasExternas(() => {
        const { resolveActiveReglasEndpointId, tenantGlobalActor, saFilterByEndpoint, resolveSaIdCanonicoParaReglas, setSaFilterByEndpoint } = getContext();
        const efecto = () => {
            const ep = resolveActiveReglasEndpointId();
            if (ep !== 'tenant-actualizar-global-reglas')
                return;
            const jwtSa = String(tenantGlobalActor?.tenantSuperAdminId || '').trim();
            if (!jwtSa || saFilterByEndpoint[ep])
                return;
            const canonico = resolveSaIdCanonicoParaReglas(jwtSa);
            setSaFilterByEndpoint((prev) => ({ ...prev, [ep]: canonico || jwtSa }));
        };
        return efecto();
    }, dependencies);
}
/** Efecto de ActualizarReglasPorSa: conserva dependencias y limpieza. */
export function useGobernanzaActualizarReglasPorSaEffect(getContext: () => {
    resolveActiveReglasEndpointId: () => string | null;
    saFilterByEndpoint: Record<string, string>;
    tenantGlobalActor: {
        rol?: string;
        tenantGlobalId?: string | null;
        tenantSuperAdminId?: string | null;
        tenantCorporativoId?: string | null;
        jwtTienePoliticaHerenciaRutas?: boolean;
        saJerarquiaTieneCorporativoEnCounters?: boolean;
        corporativoJerarquiaAutoId?: string | null;
        corporativoIdsJerarquia?: string[];
        tipoTenantAutoId?: string | null;
    };
    refreshReglasCatalogoPorSaActualizar: (endpointId: string, saId: string) => Promise<{
        rulesMap: CatalogoReglas;
        options: ReglaOption[];
    }>;
    ruleCatalogRef: React.RefObject<CatalogoReglas>;
    actualizarReglasGlobalesSoloLectura: () => boolean;
    seleccionarReglaJerarquiaPorSaActualizar: (endpointId: string, saId: string, catalogOverride?: CatalogoReglas) => void;
    tenantFilterByEndpoint: Record<string, string>;
    ensureReglaSeleccionadaParaVista: (endpointId: string) => void;
    getTenantGlobalesOpcionesPorSaActualizar: (saId: string, catalogOverride?: CatalogoReglas) => TenantGlobal[];
    setTenantFilterByEndpoint: React.Dispatch<React.SetStateAction<Record<string, string>>>;
    seleccionarReglaParametrizadaPorTenantActualizar: (endpointId: string, tenantId: string, catalogOverride?: CatalogoReglas) => void;
    aplicarUsuariosDesdeJerarquiaRef: (endpointId: string, tgId: string) => void;
    cargarUsuariosParaEndpoint: (endpointId: string, tenantGlobalId: string) => Promise<{
        id: string;
        label: string;
    }[]>;
}, dependencies: React.DependencyList | undefined) {
    useEfectoDependenciasExternas(() => {
        const { resolveActiveReglasEndpointId, saFilterByEndpoint, tenantGlobalActor, refreshReglasCatalogoPorSaActualizar, ruleCatalogRef, actualizarReglasGlobalesSoloLectura, seleccionarReglaJerarquiaPorSaActualizar, tenantFilterByEndpoint, ensureReglaSeleccionadaParaVista, getTenantGlobalesOpcionesPorSaActualizar, setTenantFilterByEndpoint, seleccionarReglaParametrizadaPorTenantActualizar, aplicarUsuariosDesdeJerarquiaRef, cargarUsuariosParaEndpoint } = getContext();
        const efecto = () => {
            const ep = resolveActiveReglasEndpointId();
            if (ep !== 'tenant-actualizar-global-reglas')
                return;
            const saSel = String(saFilterByEndpoint[ep] || tenantGlobalActor?.tenantSuperAdminId || '').trim();
            if (!saSel)
                return;
            let cancelled = false;
            const cargarReglaSeleccionada = async () => {
                // Solo consultar al seleccionar; escribir requiere Guardar o Sincronizar.
                const { rulesMap } = await refreshReglasCatalogoPorSaActualizar(ep, saSel);
                if (cancelled)
                    return;
                // Usar ref para evitar que ruleCatalog en deps cause el loop delta.
                const catalogMerged = { ...ruleCatalogRef.current, ...rulesMap };
                if (!actualizarReglasGlobalesSoloLectura()) {
                    // La respuesta acaba de ser consultada para este SA: evita que reglas de otras
                    // ramas ya presentes en el catálogo vuelvan ambigua la selección.
                    seleccionarReglaJerarquiaPorSaActualizar(ep, saSel, rulesMap);
                }
                const tenantActual = String(tenantFilterByEndpoint[ep] || '').trim();
                if (tenantActual) {
                    ensureReglaSeleccionadaParaVista(ep);
                    return;
                }
                const opts = getTenantGlobalesOpcionesPorSaActualizar(saSel, catalogMerged);
                if (!opts.length)
                    return;
                const autoTg = String(opts[0]?.id || '').trim();
                if (!autoTg)
                    return;
                if (actualizarReglasGlobalesSoloLectura() || opts.length === 1) {
                    setTenantFilterByEndpoint((prev) => (prev[ep] === autoTg ? prev : { ...prev, [ep]: autoTg }));
                    seleccionarReglaParametrizadaPorTenantActualizar(ep, autoTg, catalogMerged);
                    if (!isTenantSuperAdminScopeOption(autoTg)) {
                        aplicarUsuariosDesdeJerarquiaRef(ep, autoTg);
                        void cargarUsuariosParaEndpoint(ep, autoTg);
                    }
                }
            };
            void cargarReglaSeleccionada();
            return () => {
                cancelled = true;
            };
        };
        return efecto();
    }, dependencies);
}
/** Efecto de FiltroTenantReglas: conserva dependencias y limpieza. */
export function useGobernanzaFiltroTenantReglasEffect(getContext: () => {
    resolveActiveReglasEndpointId: () => string | null;
    resolveTenantGlobalParaReglasEndpoint: (endpointId: string) => string;
    ensureReglaSeleccionadaParaVista: (endpointId: string) => void;
}, dependencies: React.DependencyList | undefined) {
    useEfectoDependenciasExternas(() => {
        const { resolveActiveReglasEndpointId, resolveTenantGlobalParaReglasEndpoint, ensureReglaSeleccionadaParaVista } = getContext();
        const efecto = () => {
            const ep = resolveActiveReglasEndpointId();
            if (ep !== 'tenant-actualizar-global-reglas')
                return;
            const tenantFiltro = resolveTenantGlobalParaReglasEndpoint(ep);
            if (!tenantFiltro)
                return;
            ensureReglaSeleccionadaParaVista(ep);
        };
        return efecto();
    }, dependencies);
}
/** Efecto de RecorteCatalogoReglas: conserva dependencias y limpieza. */
export function useGobernanzaRecorteCatalogoReglasEffect(getContext: () => {
    endpointModal: EndpointSpec | null;
    useModuloInlineFlow: boolean;
    inlineModuloMenu: GobernanzaMenuSnapshot;
    tenantGlobalActor: {
        rol?: string;
        tenantGlobalId?: string | null;
        tenantSuperAdminId?: string | null;
        tenantCorporativoId?: string | null;
        jwtTienePoliticaHerenciaRutas?: boolean;
        saJerarquiaTieneCorporativoEnCounters?: boolean;
        corporativoJerarquiaAutoId?: string | null;
        corporativoIdsJerarquia?: string[];
        tipoTenantAutoId?: string | null;
    };
    getDiosReglaTenantsSel: (endpointId: string) => string[];
    setDiosReglaTenantsSelFor: (endpointId: string, tenantIds: string[]) => void;
    getFieldValue: (endpointId: string, key: string) => string;
    setFieldValue: (endpointId: string, key: string, value: string) => void;
    aplicarSecurityPlatformDesdeSaDiosRegla: (endpointId: string, saId: string) => void;
    dominioPorSaMap: Map<string, string>;
}, dependencies: React.DependencyList | undefined) {
    useEfectoDependenciasExternas(() => {
        const { endpointModal, useModuloInlineFlow, inlineModuloMenu, tenantGlobalActor, getDiosReglaTenantsSel, setDiosReglaTenantsSelFor, getFieldValue, setFieldValue, aplicarSecurityPlatformDesdeSaDiosRegla, dominioPorSaMap } = getContext();
        const efecto = () => {
            const ep = endpointModal?.id ?? (useModuloInlineFlow ? inlineModuloMenu.activeEndpoint?.id : null);
            if (!ep)
                return;
            if (ep !== 'tenant-crear-dios-reglas' && ep !== 'tenant-actualizar-dios-reglas')
                return;
            const jwtSa = String(tenantGlobalActor?.tenantSuperAdminId || '').trim();
            if (!jwtSa)
                return;
            if (!getDiosReglaTenantsSel(ep).length) {
                setDiosReglaTenantsSelFor(ep, [jwtSa]);
            }
            if (!getFieldValue(ep, 'tenantSuperAdmin').trim()) {
                setFieldValue(ep, 'tenantSuperAdmin', jwtSa);
            }
            const selectedSa = getDiosReglaTenantsSel(ep)[0] || getFieldValue(ep, 'tenantSuperAdmin').trim() || jwtSa;
            aplicarSecurityPlatformDesdeSaDiosRegla(ep, selectedSa);
            const dominio = resolveDominioTenatPorSa(dominioPorSaMap, selectedSa);
            if (dominio)
                setFieldValue(ep, 'dominioTenatGlobales', dominio);
        };
        return efecto();
    }, dependencies);
}
/** Efecto de SuiteSeleccionada: conserva dependencias y limpieza. */
export function useGobernanzaSuiteSeleccionadaEffect(getContext: () => {
    endpointModal: EndpointSpec | null;
    useModuloInlineFlow: boolean;
    inlineModuloMenu: GobernanzaMenuSnapshot;
    tenantGlobalActor: {
        rol?: string;
        tenantGlobalId?: string | null;
        tenantSuperAdminId?: string | null;
        tenantCorporativoId?: string | null;
        jwtTienePoliticaHerenciaRutas?: boolean;
        saJerarquiaTieneCorporativoEnCounters?: boolean;
        corporativoJerarquiaAutoId?: string | null;
        corporativoIdsJerarquia?: string[];
        tipoTenantAutoId?: string | null;
    };
    getDiosReglaTenantsSel: (endpointId: string) => string[];
    getFieldValue: (endpointId: string, key: string) => string;
    aplicarSecurityPlatformDesdeSaDiosRegla: (endpointId: string, saId: string) => void;
}, dependencies: React.DependencyList | undefined) {
    useEfectoDependenciasExternas(() => {
        const { endpointModal, useModuloInlineFlow, inlineModuloMenu, tenantGlobalActor, getDiosReglaTenantsSel, getFieldValue, aplicarSecurityPlatformDesdeSaDiosRegla } = getContext();
        const efecto = () => {
            const ep = endpointModal?.id ?? (useModuloInlineFlow ? inlineModuloMenu.activeEndpoint?.id : null);
            if (!ep)
                return;
            if (ep !== 'tenant-crear-dios-reglas' && ep !== 'tenant-actualizar-dios-reglas')
                return;
            const jwtSa = String(tenantGlobalActor?.tenantSuperAdminId || '').trim();
            const selectedSa = getDiosReglaTenantsSel(ep)[0] || getFieldValue(ep, 'tenantSuperAdmin').trim() || jwtSa;
            if (!selectedSa)
                return;
            aplicarSecurityPlatformDesdeSaDiosRegla(ep, selectedSa);
        };
        return efecto();
    }, dependencies);
}
/** Efecto de SeleccionVistasCrear: conserva dependencias y limpieza. */
export function useGobernanzaSeleccionVistasCrearEffect(getContext: () => {
    endpointModal: EndpointSpec | null;
    useModuloInlineFlow: boolean;
    inlineModuloMenu: GobernanzaMenuSnapshot;
    tenantGlobalActor: {
        rol?: string;
        tenantGlobalId?: string | null;
        tenantSuperAdminId?: string | null;
        tenantCorporativoId?: string | null;
        jwtTienePoliticaHerenciaRutas?: boolean;
        saJerarquiaTieneCorporativoEnCounters?: boolean;
        corporativoJerarquiaAutoId?: string | null;
        corporativoIdsJerarquia?: string[];
        tipoTenantAutoId?: string | null;
    };
    getDiosReglaTenantsSel: (endpointId: string) => string[];
    getFieldValue: (endpointId: string, key: string) => string;
    dominioPorSaMap: Map<string, string>;
    setFieldValue: (endpointId: string, key: string, value: string) => void;
}, dependencies: React.DependencyList | undefined) {
    useEfectoDependenciasExternas(() => {
        const { endpointModal, useModuloInlineFlow, inlineModuloMenu, tenantGlobalActor, getDiosReglaTenantsSel, getFieldValue, dominioPorSaMap, setFieldValue } = getContext();
        const efecto = () => {
            const ep = endpointModal?.id ?? (useModuloInlineFlow ? inlineModuloMenu.activeEndpoint?.id : null);
            if (!ep)
                return;
            if (ep !== 'tenant-crear-dios-reglas' && ep !== 'tenant-actualizar-dios-reglas')
                return;
            const jwtSa = String(tenantGlobalActor?.tenantSuperAdminId || '').trim();
            const selectedSa = getDiosReglaTenantsSel(ep)[0] || getFieldValue(ep, 'tenantSuperAdmin').trim() || jwtSa;
            const dominio = resolveDominioTenatPorSa(dominioPorSaMap, selectedSa);
            if (dominio)
                setFieldValue(ep, 'dominioTenatGlobales', dominio);
        };
        return efecto();
    }, dependencies);
}
/** Efecto de SeleccionAccionesCrear: conserva dependencias y limpieza. */
export function useGobernanzaSeleccionAccionesCrearEffect(getContext: () => {
    endpointModal: EndpointSpec | null;
    useModuloInlineFlow: boolean;
    inlineModuloMenu: GobernanzaMenuSnapshot;
    tenantGlobalActor: {
        rol?: string;
        tenantGlobalId?: string | null;
        tenantSuperAdminId?: string | null;
        tenantCorporativoId?: string | null;
        jwtTienePoliticaHerenciaRutas?: boolean;
        saJerarquiaTieneCorporativoEnCounters?: boolean;
        corporativoJerarquiaAutoId?: string | null;
        corporativoIdsJerarquia?: string[];
        tipoTenantAutoId?: string | null;
    };
    getDiosReglaTenantsSel: (endpointId: string) => string[];
    getFieldValue: (endpointId: string, key: string) => string;
    resolverReglaDiosParaSa: (saId: string) => {
        regla: Record<string, unknown> | undefined;
        origen: "propia" | "padre" | "ninguna";
    };
    getDiosReglaUsuariosPorTenantSel: (endpointId: string) => Record<string, string[]>;
    reglaDiosAplicadaRef: React.RefObject<string>;
    aplicarReglaDiosParametrizadaAlFormulario: (endpointId: string, saId: string) => void;
}, dependencies: React.DependencyList | undefined) {
    useEfectoDependenciasExternas(() => {
        const { endpointModal, useModuloInlineFlow, inlineModuloMenu, tenantGlobalActor, getDiosReglaTenantsSel, getFieldValue, resolverReglaDiosParaSa, getDiosReglaUsuariosPorTenantSel, reglaDiosAplicadaRef, aplicarReglaDiosParametrizadaAlFormulario } = getContext();
        const efecto = () => {
            const ep = endpointModal?.id ?? (useModuloInlineFlow ? inlineModuloMenu.activeEndpoint?.id : null);
            if (!ep)
                return;
            if (ep !== 'tenant-crear-dios-reglas' && ep !== 'tenant-actualizar-dios-reglas')
                return;
            const jwtSa = String(tenantGlobalActor?.tenantSuperAdminId || '').trim();
            const selectedSa = getDiosReglaTenantsSel(ep)[0] || getFieldValue(ep, 'tenantSuperAdmin').trim() || jwtSa;
            if (!selectedSa)
                return;
            // Se precarga cuando cambia el SA elegido o llega una regla que antes no estaba (el catálogo puede cargar
            // después); un simple refresco del catálogo no vuelve a aplicarla ni pisa lo que el usuario marcó.
            const { origen } = resolverReglaDiosParaSa(selectedSa);
            // Elegir a un usuario del tenant también trae la regla del padre (la firma cambia con la selección).
            const usuariosElegidos = (getDiosReglaUsuariosPorTenantSel(ep)[selectedSa] ?? []).join(',');
            const firma = `${ep}|${selectedSa}|${origen}|${usuariosElegidos}`;
            if (reglaDiosAplicadaRef.current === firma)
                return;
            reglaDiosAplicadaRef.current = firma;
            aplicarReglaDiosParametrizadaAlFormulario(ep, selectedSa);
        };
        return efecto();
    }, dependencies);
}
/** Efecto de PrefillReglasTenant: conserva dependencias y limpieza. */
export function useGobernanzaPrefillReglasTenantEffect(getContext: () => {
    endpointModal: EndpointSpec | null;
    useModuloInlineFlow: boolean;
    inlineModuloMenu: GobernanzaMenuSnapshot;
    resolveSaParaReglasGlobalesEndpoint: (endpointId: string) => string;
    getDiosReglaUsuariosPorTenantSel: (endpointId: string) => Record<string, string[]>;
    ruleCatalog: CatalogoReglas;
    reglaUsuarioAplicadaRef: React.RefObject<string>;
    setFieldValue: (endpointId: string, key: string, value: string) => void;
    setCatalogSelectionFor: (endpointId: string, next: CatalogSelection) => void;
    setReglasPoliticasRuntimeSel: React.Dispatch<React.SetStateAction<Record<string, string[]>>>;
}, dependencies: React.DependencyList | undefined) {
    useEfectoDependenciasExternas(() => {
        const { endpointModal, useModuloInlineFlow, inlineModuloMenu, resolveSaParaReglasGlobalesEndpoint, getDiosReglaUsuariosPorTenantSel, ruleCatalog, reglaUsuarioAplicadaRef, setFieldValue, setCatalogSelectionFor, setReglasPoliticasRuntimeSel } = getContext();
        const efecto = () => {
            const ep = 'tenant-actualizar-global-reglas';
            if (endpointModal?.id !== ep && !(useModuloInlineFlow && inlineModuloMenu.activeEndpoint?.id === ep))
                return;
            const saSel = resolveSaParaReglasGlobalesEndpoint(ep);
            const usuarioSel = String((getDiosReglaUsuariosPorTenantSel(ep)[saSel] ?? [])[0] || '').trim();
            if (!saSel || !usuarioSel)
                return;
            const entrada = Object.entries(ruleCatalog).find(([, regla]: [
                string,
                Record<string, unknown>
            ]) => {
                const delSa = (Array.isArray(regla?.generacionTenatGlobales) ? regla.generacionTenatGlobales : [])
                    .some((g: Record<string, unknown>) => String(g?._id || g || '').trim() === saSel);
                const delUsuario = (Array.isArray(regla?.usuariosAlcanceIds) ? regla.usuariosAlcanceIds : [])
                    .some((u: Record<string, unknown>) => idsPermisoRefsCoinciden(u?._id || u, usuarioSel));
                return delSa && delUsuario;
            });
            const firmaUsuario = `${saSel}|${usuarioSel}|${entrada ? entrada[0] : 'sin-regla'}`;
            if (reglaUsuarioAplicadaRef.current === firmaUsuario)
                return;
            reglaUsuarioAplicadaRef.current = firmaUsuario;
            if (entrada) {
                setFieldValue(ep, 'x-regla-id', String((entrada[1] as Record<string, unknown>)?.iud || entrada[0]));
            }
            else {
                // Sin regla propia: no se arrastra lo marcado del tenant principal; se parametriza desde cero para el usuario.
                setCatalogSelectionFor(ep, { vistas: [], acciones: [] });
                setReglasPoliticasRuntimeSel((prev) => ({ ...prev, [ep]: [] }));
            }
        };
        return efecto();
    }, dependencies);
}
/** Efecto de AccionesDiosIniciales: conserva dependencias y limpieza. */
export function useGobernanzaAccionesDiosInicialesEffect(getContext: () => {
    acciones: Accion[];
    setDiosReglaAccionesSeleccion: React.Dispatch<React.SetStateAction<Record<string, string[]>>>;
}, dependencies: React.DependencyList | undefined) {
    useEfectoDependenciasExternas(() => {
        const { acciones, setDiosReglaAccionesSeleccion } = getContext();
        const efecto = () => {
            if (!acciones.length)
                return;
            setDiosReglaAccionesSeleccion((prev) => {
                const k = 'tenant-crear-dios-reglas';
                if (prev[k]?.length)
                    return prev;
                return { ...prev, [k]: acciones.map((a) => a.id) };
            });
        };
        return efecto();
    }, dependencies);
}
/** Efecto de RecursosDiosIniciales: conserva dependencias y limpieza. */
export function useGobernanzaRecursosDiosInicialesEffect(getContext: () => {
    diosRecursosJerarquiaFlat: DiosRecursoRow[];
    vistas: Vista[];
    rutasJerarquia: NodoRuta[];
    setDiosReglaRecursosSeleccion: React.Dispatch<React.SetStateAction<Record<string, string[]>>>;
}, dependencies: React.DependencyList | undefined) {
    useEfectoDependenciasExternas(() => {
        const { diosRecursosJerarquiaFlat, vistas, rutasJerarquia, setDiosReglaRecursosSeleccion } = getContext();
        const efecto = () => {
            const fromCounter = diosRecursosJerarquiaFlat.map((r) => r._id).filter(Boolean);
            const fromVistas = vistas.map((v) => String(v.id || '').trim()).filter(Boolean);
            const fromTree = !fromCounter.length && !fromVistas.length && rutasJerarquia.length
                ? collectFormularioLikeNodes(rutasJerarquia)
                    .map((n: Record<string, unknown>) => String(n?._id || '').trim())
                    .filter(Boolean)
                : [];
            const seed = fromCounter.length
                ? fromCounter
                : fromVistas.length
                    ? fromVistas
                    : fromTree;
            if (!seed.length)
                return;
            setDiosReglaRecursosSeleccion((prev) => {
                const k = 'tenant-crear-dios-reglas';
                if (prev[k]?.length)
                    return prev;
                return { ...prev, [k]: seed };
            });
        };
        return efecto();
    }, dependencies);
}

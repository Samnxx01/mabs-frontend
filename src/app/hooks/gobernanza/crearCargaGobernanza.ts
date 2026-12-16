import type { GobernanzaMenuSnapshot } from '@/app/types/gobernanza/GobernanzaMenuSnapshot';
/** @module Carga y coordinacion de catalogos. */
import { getParametrizacionWidgetBrandingAccionesPublico, getSeguridadRutasListarRutasAdmin } from "@/app/services/admin/parametrosGobernanzaService";
import { gobernanzaEntityId } from "@/app/services/gobernanza/support/gobernanzaEntityId";
import { resolveReglaLegacyId, resolveReglaPublicId } from "@/app/services/gobernanza/support/gobernanzaReglaEntityId";
import { ALL_HYDRATE_BUNDLES, fetchHydrateBundles, resolveHydrateBundles, type HydrateBundle, type HydrateBundleResults } from "@/app/services/gobernanza/support/parametrosGobernanzaHydrate";
import { buildTenantGlobalContextLabel, pickArray, pickTenantCorporate, pickTenantCorreo, safeAccionEtiqueta, type Accion, type ContextOption, type GenericSelectOption, type HeredaGlobalOption, type HeredaScope, type NodoRuta, type ReglaOption, type SaJerarquiaMeta, type TenantCorporativoOption, type TenantGlobal, type Vista } from "@/app/services/gobernanza/support/parametrosGobernanzaPureHelpers";
import { type SaJerarquiaCounterIndice } from "@/app/services/gobernanza/support/saJerarquiaCounterFilter";
import { tenantGlobalOptionsFromJerarquiaUsuarios } from "@/app/services/gobernanza/support/tenantGlobalJerarquiaHelpers";
import { buildTenantGlobalSelectsEnriched, buildTenantGlobalSelectsFromApi } from "@/app/services/gobernanza/support/tenantGlobalSelectHelpers";
import { type JerarquiaResponse } from "@/app/services/tenantUsuariosService";
import type { EndpointSection, EndpointSpec } from "@/app/types/gobernanza/support/parametrosGobernanzaTypes";
import React from "react";
import { toast } from "react-toastify";
/** Carga y coordinacion de catalogos. */
export function crearCargaGobernanza(getContext: () => {
    hydrateSessionRef: React.RefObject<{
        promise: Promise<void> | null;
        finishedAt: number;
        resultados?: HydrateBundleResults;
        solicitudes?: Partial<Record<HydrateBundle, symbol>>;
    }>;
    HYDRATE_DEDUPE_MS: number;
    setLoadingData: React.Dispatch<React.SetStateAction<boolean>>;
    inlineModuloMenu: GobernanzaMenuSnapshot;
    endpointModal: EndpointSpec | null;
    preferredActionId: string | null;
    initialEndpointId: string | null;
    mode: "full" | "rules" | "superAdmin" | "superAdminRules";
    activeSection: EndpointSection;
    isRulesMode: boolean;
    effectiveOperacionesHub: boolean;
    hydrateBundlesLoadedRef: React.RefObject<Set<HydrateBundle>>;
    setTenantGlobalActor: React.Dispatch<React.SetStateAction<{
        rol?: string;
        tenantGlobalId?: string | null;
        tenantSuperAdminId?: string | null;
        tenantCorporativoId?: string | null;
        jwtTienePoliticaHerenciaRutas?: boolean;
        saJerarquiaTieneCorporativoEnCounters?: boolean;
        corporativoJerarquiaAutoId?: string | null;
        corporativoIdsJerarquia?: string[];
        tipoTenantAutoId?: string | null;
    }>>;
    setTenantGlobalSelects: React.Dispatch<React.SetStateAction<Record<string, GenericSelectOption[]>>>;
    setTenantGlobalSelectsDebug: React.Dispatch<React.SetStateAction<string>>;
    setTenantSuperAdminsJerarquiaCounters: React.Dispatch<React.SetStateAction<SaJerarquiaMeta[]>>;
    setJerarquiaSaCounters: React.Dispatch<React.SetStateAction<SaJerarquiaCounterIndice[]>>;
    jerarquiaUsuariosRef: React.RefObject<JerarquiaResponse | null>;
    setTenantGlobales: React.Dispatch<React.SetStateAction<TenantGlobal[]>>;
    setTenantCorporativos: React.Dispatch<React.SetStateAction<TenantCorporativoOption[]>>;
    setVistas: React.Dispatch<React.SetStateAction<Vista[]>>;
    setAcciones: React.Dispatch<React.SetStateAction<Accion[]>>;
    setHerenciasUsuario: React.Dispatch<React.SetStateAction<any[]>>;
    setDominioPlataformaSistema: React.Dispatch<React.SetStateAction<string>>;
    setReglas: React.Dispatch<React.SetStateAction<ReglaOption[]>>;
    setRuleCatalog: React.Dispatch<React.SetStateAction<Record<string, any>>>;
    setContextos: React.Dispatch<React.SetStateAction<ContextOption[]>>;
    setHeredaGlobalOptions: React.Dispatch<React.SetStateAction<HeredaGlobalOption[]>>;
    setHeredaGlobalScopeById: React.Dispatch<React.SetStateAction<Record<string, HeredaScope>>>;
    setRutasJerarquia: React.Dispatch<React.SetStateAction<NodoRuta[]>>;
    hydrateDeferredRef: React.RefObject<number | null>;
}) {
    const hydrateData = (...args: Parameters<((options?: {
        force?: boolean;
        bundles?: Set<HydrateBundle>;
    }) => Promise<void>)>) => {
        const { hydrateSessionRef, HYDRATE_DEDUPE_MS, setLoadingData, inlineModuloMenu, endpointModal, preferredActionId, initialEndpointId, mode, activeSection, isRulesMode, effectiveOperacionesHub, hydrateBundlesLoadedRef, setTenantGlobalActor, setTenantGlobalSelects, setTenantGlobalSelectsDebug, setTenantSuperAdminsJerarquiaCounters, setJerarquiaSaCounters, jerarquiaUsuariosRef, setTenantGlobales, setTenantCorporativos, setVistas, setAcciones, setHerenciasUsuario, setDominioPlataformaSistema, setReglas, setRuleCatalog, setContextos, setHeredaGlobalOptions, setHeredaGlobalScopeById, setRutasJerarquia, hydrateDeferredRef } = getContext();
        const ejecutar = async (options?: {
            force?: boolean;
            bundles?: Set<HydrateBundle>;
        }) => {
            const force = options?.force === true;
            const isBackground = Boolean(options?.bundles?.size);
            const now = Date.now();
            if (!force && !isBackground && hydrateSessionRef.current.promise) {
                return hydrateSessionRef.current.promise;
            }
            if (!force && !isBackground && now - hydrateSessionRef.current.finishedAt < HYDRATE_DEDUPE_MS) {
                return;
            }
            const task = (async () => {
                if (!isBackground)
                    setLoadingData(true);
                try {
                    let actorTenantSuperAdminId = '';
                    let actorTenantGlobalId = '';
                    let vistasResolved: Vista[] = [];
                    let accionesResolved: Accion[] = [];
                    const endpointId = String(inlineModuloMenu.activeEndpoint?.id ||
                        endpointModal?.id ||
                        preferredActionId ||
                        initialEndpointId ||
                        '').trim() || null;
                    const priorityBundles = options?.bundles ??
                        resolveHydrateBundles({
                            mode,
                            activeSection,
                            endpointId,
                            isRulesMode,
                            operacionesHub: effectiveOperacionesHub,
                        });
                    if (force) {
                        priorityBundles.forEach((bundle) => hydrateBundlesLoadedRef.current.delete(bundle));
                    }
                    const bundlesToFetch = force
                        ? priorityBundles
                        : new Set([...priorityBundles].filter((b) => !hydrateBundlesLoadedRef.current.has(b)));
                    let bundleResults: HydrateBundleResults = { ...hydrateSessionRef.current.resultados };
                    if (bundlesToFetch.size) {
                        const solicitud = Symbol('carga-gobernanza');
                        const solicitudes = hydrateSessionRef.current.solicitudes ??= {};
                        bundlesToFetch.forEach((bundle) => {
                            solicitudes[bundle] = solicitud;
                            if (bundle === 'selects' || bundle === 'selectsLite') {
                                solicitudes.selects = solicitud;
                                solicitudes.selectsLite = solicitud;
                            }
                        });
                        const nuevos = await fetchHydrateBundles(bundlesToFetch);
                        bundleResults = { ...hydrateSessionRef.current.resultados };
                        bundlesToFetch.forEach((b) => {
                            if (solicitudes[b] !== solicitud || !nuevos[b]) return;
                            bundleResults[b] = nuevos[b];
                            if (b === 'selectsLite') {
                                delete bundleResults.selects;
                                hydrateBundlesLoadedRef.current.delete('selects');
                            }
                            if (nuevos[b]?.status === 'fulfilled') hydrateBundlesLoadedRef.current.add(b);
                        });
                        hydrateSessionRef.current.resultados = bundleResults;
                    }
                    const pickBundle = (primary: HydrateBundle, fallback?: HydrateBundle): PromiseSettledResult<unknown> => {
                        const hit = bundleResults[primary] ?? (fallback ? bundleResults[fallback] : undefined);
                        return hit ?? { status: 'rejected', reason: new Error('bundle not loaded') };
                    };
                    const selectsRes = pickBundle('selects', 'selectsLite');
                    const rutasRes = pickBundle('vistas');
                    const accionesRes = pickBundle('acciones');
                    const herenciasRes = pickBundle('herencias');
                    const reglasRes = pickBundle('reglas');
                    const tenantsDestinoRes = pickBundle('tenantsDestino');
                    const contextosRes = pickBundle('contextos');
                    const tenantCorpRes = pickBundle('tenantCorp');
                    const jerarquiaRes = pickBundle('jerarquiaRutas');
                    const jerarquiaUsuariosRes = pickBundle('jerarquiaUsuarios');
                    const heredaOptionsMap = new Map<string, HeredaGlobalOption>();
                    const heredaScopeMap: Record<string, HeredaScope> = {};
                    if (selectsRes.status === 'fulfilled') {
                        const data = (selectsRes.value as any)?.data || {};
                        actorTenantSuperAdminId = String(data?.actor?.tenantSuperAdminId || '').trim();
                        actorTenantGlobalId = String(data?.actor?.tenantGlobalId || '').trim();
                        setTenantGlobalActor({
                            rol: String(data?.actor?.rol || '').trim(),
                            tenantGlobalId: data?.actor?.tenantGlobalId ? String(data.actor.tenantGlobalId) : null,
                            tenantSuperAdminId: data?.actor?.tenantSuperAdminId ? String(data.actor.tenantSuperAdminId) : null,
                            tenantCorporativoId: data?.actor?.tenantCorporativoId ? String(data.actor.tenantCorporativoId) : null,
                            jwtTienePoliticaHerenciaRutas: data?.actor?.jwtTienePoliticaHerenciaRutas === true,
                            saJerarquiaTieneCorporativoEnCounters: typeof data?.actor?.saJerarquiaTieneCorporativoEnCounters === 'boolean'
                                ? data.actor.saJerarquiaTieneCorporativoEnCounters
                                : undefined,
                            corporativoJerarquiaAutoId: data?.actor?.corporativoJerarquiaAutoId
                                ? String(data.actor.corporativoJerarquiaAutoId)
                                : null,
                            corporativoIdsJerarquia: Array.isArray(data?.actor?.corporativoIdsJerarquia)
                                ? data.actor.corporativoIdsJerarquia.map((x: unknown) => String(x)).filter(Boolean)
                                : undefined,
                            tipoTenantAutoId: data?.actor?.tipoTenantAutoId
                                ? String(data.actor.tipoTenantAutoId)
                                : null,
                        });
                        const enrichedSelects = bundlesToFetch.has('selectsLite') && !bundlesToFetch.has('selects')
                            ? buildTenantGlobalSelectsFromApi(data)
                            : await buildTenantGlobalSelectsEnriched(data);
                        setTenantGlobalSelects(enrichedSelects);
                        setTenantGlobalSelectsDebug(`Selects: niveles-config=${Array.isArray(data.nivelesGlobales) ? data.nivelesGlobales.length : 0}, tipos=${Array.isArray(data.tiposTenant) ? data.tiposTenant.length : 0}, dominios=${Array.isArray(data.dominios) ? data.dominios.length : 0}, dominiosScope=${Array.isArray(data.dominiosScope) ? data.dominiosScope.length : 0}, ownerTypes=${Array.isArray(data.ownerTypes) ? data.ownerTypes.length : 0}, acciones=${Array.isArray(data.acciones) ? data.acciones.length : 0}, roles=${Array.isArray(data.rolesMabs) ? data.rolesMabs.length : 0}, corporativos=${Array.isArray(data.corporativosDisponibles) ? data.corporativosDisponibles.length : 0}`);
                        setTenantSuperAdminsJerarquiaCounters(Array.isArray(data.tenantSuperAdminsDesdeJerarquiaCounters) ? data.tenantSuperAdminsDesdeJerarquiaCounters : []);
                        setJerarquiaSaCounters(Array.isArray(data.jerarquiaSaCounters)
                            ? data.jerarquiaSaCounters
                                .map((r: any) => ({
                                tenantSuperAdminId: String(r?.tenantSuperAdminId || '').trim(),
                                codigoJerarquia: r?.codigoJerarquia ?? null,
                                codigoPadre: r?.codigoPadre ?? null,
                                secuenciaJerarquia: r?.secuenciaJerarquia ?? null,
                                corporativoId: r?.corporativoId ?? null,
                            }))
                                .filter((r: SaJerarquiaCounterIndice) => Boolean(r.tenantSuperAdminId))
                            : []);
                    }
                    else if (bundlesToFetch.has('selects') || bundlesToFetch.has('selectsLite')) {
                        const reason = (selectsRes as PromiseRejectedResult)?.reason as any;
                        const msg = String(reason?.message ||
                            reason?.msg ||
                            'No se pudieron cargar los selects de creacion tenant global');
                        toast.error(`Selects tenant global: ${msg}`);
                        setTenantGlobalSelects({});
                        setTenantGlobalActor({});
                        setTenantSuperAdminsJerarquiaCounters([]);
                        setJerarquiaSaCounters([]);
                        setTenantGlobalSelectsDebug(`Error selects: ${msg}`);
                    }
                    {
                        const allById = new Map<string, TenantGlobal>();
                        const selectsDataJer = selectsRes.status === 'fulfilled' ? ((selectsRes.value as any)?.data || {}) : {};
                        const jerarquiaTgMerge = Array.isArray(selectsDataJer.tenantGlobalesDesdeJerarquiaCounters)
                            ? selectsDataJer.tenantGlobalesDesdeJerarquiaCounters
                            : [];
                        // Fuente principal para select JWT-driven (scope por rol/contexto).
                        if (tenantsDestinoRes.status === 'fulfilled') {
                            const destinoPayload: any = tenantsDestinoRes.value;
                            const actorDesdeContexto = destinoPayload?.data?.actor ||
                                destinoPayload?.actor ||
                                null;
                            if (actorDesdeContexto) {
                                setTenantGlobalActor((prev) => ({
                                    rol: String(actorDesdeContexto?.rol || prev.rol || '').trim() || undefined,
                                    tenantGlobalId: actorDesdeContexto?.tenantGlobalId
                                        ? String(actorDesdeContexto.tenantGlobalId)
                                        : prev.tenantGlobalId ?? null,
                                    tenantSuperAdminId: actorDesdeContexto?.tenantSuperAdminId
                                        ? String(actorDesdeContexto.tenantSuperAdminId)
                                        : prev.tenantSuperAdminId ?? null,
                                    tenantCorporativoId: actorDesdeContexto?.tenantCorporativoId
                                        ? String(actorDesdeContexto.tenantCorporativoId)
                                        : prev.tenantCorporativoId ?? null,
                                    jwtTienePoliticaHerenciaRutas: prev.jwtTienePoliticaHerenciaRutas,
                                    saJerarquiaTieneCorporativoEnCounters: prev.saJerarquiaTieneCorporativoEnCounters,
                                    corporativoJerarquiaAutoId: prev.corporativoJerarquiaAutoId ?? null,
                                    corporativoIdsJerarquia: prev.corporativoIdsJerarquia,
                                }));
                            }
                            const destinoRows = Array.isArray(destinoPayload?.data)
                                ? destinoPayload.data
                                : pickArray(destinoPayload, ['items']).length > 0
                                    ? pickArray(destinoPayload, ['items'])
                                    : pickArray(destinoPayload?.data, ['items']);
                            destinoRows.forEach((row: any) => {
                                const id = String(row?.tenantGlobalId || row?.id || row?._id || row?.iud || '').trim();
                                if (!id)
                                    return;
                                const label = buildTenantGlobalContextLabel(row, id);
                                allById.set(id, {
                                    id,
                                    label,
                                    corporativo: pickTenantCorporate(row),
                                    correo: pickTenantCorreo(row),
                                    tenantSuperAdmin: String(row?.tenantSuperAdmin || '').trim() || undefined,
                                    tenantGlobalAdmin: String(row?.tenantGlobalAdmin || '').trim() || undefined,
                                });
                            });
                        }
                        /** GET tenant/libres devuelve solo tenantSuperAdmin; no mezclar aquí (tenantGlobal viene de contexto + selects). */
                        jerarquiaTgMerge.forEach((row: any) => {
                            const id = String(row?.id || '').trim();
                            if (!id)
                                return;
                            if (!allById.has(id)) {
                                allById.set(id, {
                                    id,
                                    label: String(row?.label || id),
                                    corporativo: row?.coporativoNombre || undefined,
                                    correo: undefined,
                                    tenantSuperAdmin: row?.tenantSuperAdminId ? String(row.tenantSuperAdminId) : undefined,
                                    tenantGlobalAdmin: undefined,
                                });
                            }
                        });
                        let listaTenants: TenantGlobal[];
                        /** Fuente autorizada para gobernanza: coincide con GET selects (counters + corporativo). */
                        if (jerarquiaTgMerge.length > 0) {
                            listaTenants = jerarquiaTgMerge
                                .map((row: any) => {
                                const id = String(row?.id || '').trim();
                                if (!id)
                                    return null;
                                const rich = allById.get(id);
                                return {
                                    id,
                                    label: rich?.label || String(row?.label || id),
                                    corporativo: rich?.corporativo || row?.coporativoNombre || undefined,
                                    correo: rich?.correo,
                                    /** Preferir SA del GET selects (jerarquía JWT); el TG en Mongo puede tener otro tenantSuperAdmin (sub-SA). */
                                    tenantSuperAdmin: (row?.tenantSuperAdminId ? String(row.tenantSuperAdminId) : '').trim() ||
                                        rich?.tenantSuperAdmin ||
                                        undefined,
                                    tenantGlobalAdmin: rich?.tenantGlobalAdmin,
                                } as TenantGlobal;
                            })
                                .filter(Boolean) as TenantGlobal[];
                        }
                        else {
                            listaTenants = Array.from(allById.values());
                            const idsJerarquiaConCorp = new Set(jerarquiaTgMerge.map((row: any) => String(row?.id || '').trim()).filter(Boolean));
                            if (idsJerarquiaConCorp.size > 0) {
                                listaTenants = listaTenants.filter((t) => idsJerarquiaConCorp.has(String(t.id || '').trim()));
                            }
                        }
                        /** Mismo universo TG que el organigrama «Usuarios tenant» (JWT + counters global / árbol). */
                        if (jerarquiaUsuariosRes.status === 'fulfilled') {
                            const jr = jerarquiaUsuariosRes.value as JerarquiaResponse;
                            jerarquiaUsuariosRef.current = jr;
                            const desdeOrg = tenantGlobalOptionsFromJerarquiaUsuarios(jr);
                            const byId = new Map(listaTenants.map((t) => [String(t.id || '').trim(), t]));
                            desdeOrg.forEach((row) => {
                                const id = String(row.id || '').trim();
                                if (!id)
                                    return;
                                const prev = byId.get(id);
                                if (!prev) {
                                    byId.set(id, {
                                        id,
                                        label: row.label,
                                        corporativo: row.corporativo,
                                        tenantSuperAdmin: row.tenantSuperAdmin,
                                        tenantGlobalAdmin: row.tenantGlobalAdmin,
                                    });
                                }
                                else {
                                    byId.set(id, {
                                        ...prev,
                                        label: prev.label && prev.label.length >= row.label.length ? prev.label : row.label,
                                        tenantSuperAdmin: prev.tenantSuperAdmin || row.tenantSuperAdmin,
                                        tenantGlobalAdmin: prev.tenantGlobalAdmin || row.tenantGlobalAdmin,
                                    });
                                }
                            });
                            listaTenants = Array.from(byId.values());
                        }
                        /** Respaldo: registrados del GET selects (modo libre SA / árbol vacío). */
                        const registradosRaw = Array.isArray(selectsDataJer.tenantGlobalesRegistrados)
                            ? selectsDataJer.tenantGlobalesRegistrados
                            : [];
                        if (registradosRaw.length > 0) {
                            const byIdReg = new Map(listaTenants.map((t) => [String(t.id || '').trim(), t]));
                            registradosRaw.forEach((row: any) => {
                                const id = String(row?.id || row?._id || '').trim();
                                if (!id)
                                    return;
                                const prev = byIdReg.get(id);
                                const rol = String(row?.rol || 'TENANT').trim();
                                const corp = String(row?.coporativoNombre || '').trim();
                                const label = `${rol}${corp ? ` · ${corp}` : ''} · …${id.slice(-8)}`;
                                if (!prev) {
                                    byIdReg.set(id, { id, label, corporativo: corp || undefined });
                                }
                                else if (!prev.label || prev.label === id) {
                                    byIdReg.set(id, { ...prev, label });
                                }
                            });
                            listaTenants = Array.from(byIdReg.values());
                        }
                        setTenantGlobales(listaTenants);
                    }
                    if (tenantCorpRes.status === 'fulfilled') {
                        const rowsCorp = pickArray(tenantCorpRes.value, ['data', 'items']);
                        const corporativosDetectados = rowsCorp
                            .map((row: any) => {
                            const id = String(row?.id || row?._id || row?.iud || '').trim();
                            const tenantGlobalId = String(row?.tenantGlobalId ||
                                row?.tenantGlobal?._id ||
                                row?.tenantGlobal ||
                                '').trim();
                            if (!id || !tenantGlobalId)
                                return null;
                            const label = String(row?.label || row?.name || row?.nombre || id).trim();
                            return { id, tenantGlobalId, label: `${label} | ${id}` };
                        })
                            .filter(Boolean) as TenantCorporativoOption[];
                        setTenantCorporativos(corporativosDetectados);
                    }
                    if (rutasRes.status === 'fulfilled') {
                        const rows = pickArray(rutasRes.value, ['data', 'rutas', 'items']);
                        vistasResolved = rows
                            .filter((r: any) => r?.estadoRuta !== false)
                            .map((r: any) => ({ id: String(r?.iud || r?._id || r?.id || ''), label: String(r?.label || r?.name || r?.path || r?.iud || r?._id || ''), path: String(r?.path || '') }))
                            .filter((v: Vista) => v.id);
                    }
                    if (accionesRes.status === 'fulfilled') {
                        const payload = accionesRes.value as {
                            accionesSistema?: unknown;
                        } | null | undefined;
                        const source = Array.isArray(payload?.accionesSistema) ? payload.accionesSistema : [];
                        accionesResolved = source
                            .filter((a: any) => a?.estadoAccion !== false)
                            .map((a: any) => ({
                            id: gobernanzaEntityId(a),
                            label: safeAccionEtiqueta(a?.etiquetas, String(a?.method || gobernanzaEntityId(a) || '')),
                            method: String(a?.method || ''),
                        }))
                            .filter((a: Accion) => a.id);
                    }
                    if (herenciasRes.status === 'fulfilled' && (!accionesResolved.length || accionesRes.status !== 'fulfilled')) {
                        const payload = herenciasRes.value as {
                            herencias?: unknown;
                        } | null | undefined;
                        const herencias = Array.isArray(payload?.herencias) ? payload.herencias : [];
                        const map = new Map<string, Accion>();
                        herencias.forEach((h: any) => {
                            const arr = Array.isArray(h?.acciones) ? h.acciones : [];
                            arr.forEach((a: any) => {
                                const id = String(a?._id || a || '');
                                if (!id || map.has(id))
                                    return;
                                map.set(id, { id, label: safeAccionEtiqueta(a?.etiquetas, String(a?.method || id)), method: String(a?.method || '') });
                            });
                        });
                        const fromHerencia = Array.from(map.values());
                        if (fromHerencia.length)
                            accionesResolved = fromHerencia;
                    }
                    // Fallback: usar acciones del endpoint de selects (accesible para todos los roles)
                    if (!accionesResolved.length && selectsRes.status === 'fulfilled') {
                        const selectsData = (selectsRes.value as any)?.data || {};
                        const rawAcciones = Array.isArray(selectsData.acciones) ? selectsData.acciones : [];
                        const mapped = rawAcciones
                            .filter((a: any) => a?.estadoAccion !== false)
                            .map((a: any) => ({
                            id: gobernanzaEntityId(a),
                            label: safeAccionEtiqueta(a?.etiquetas, String(a?.method || a?.label || gobernanzaEntityId(a) || '')),
                            method: String(a?.method || ''),
                        }))
                            .filter((a: Accion) => a.id);
                        if (mapped.length)
                            accionesResolved = mapped;
                    }
                    if (herenciasRes.status === 'fulfilled' && (!vistasResolved.length || rutasRes.status !== 'fulfilled')) {
                        const herencias = pickArray(herenciasRes.value, ['herencias', 'data']);
                        const map = new Map<string, Vista>();
                        herencias.forEach((h: any) => {
                            const arr = Array.isArray(h?.vistas) ? h.vistas : [];
                            arr.forEach((v: any) => {
                                const id = String(v?._id || v || '');
                                if (!id || map.has(id))
                                    return;
                                map.set(id, {
                                    id,
                                    label: String(v?.label || v?.name || v?.path || id),
                                    path: String(v?.path || ''),
                                });
                            });
                        });
                        if (map.size)
                            vistasResolved = Array.from(map.values());
                    }
                    // Fallback SOLO para tenantSuperAdmin sin herencia dinámica:
                    // usar rutas de seguridad y acciones del sistema.
                    const actorEsSoloSuperAdmin = !!actorTenantSuperAdminId && !actorTenantGlobalId;
                    if (actorEsSoloSuperAdmin && !vistasResolved.length) {
                        try {
                            const fallbackRutas: any = await getSeguridadRutasListarRutasAdmin();
                            const rowsFallback = pickArray(fallbackRutas, ['data', 'items', 'rutas']);
                            const mapped = rowsFallback
                                .filter((r: any) => r?.estadoRuta !== false)
                                .map((r: any) => ({ id: String(r?._id || r?.iud || r?.id || ''), label: String(r?.label || r?.name || r?.path || r?._id || ''), path: String(r?.path || '') }))
                                .filter((v: Vista) => v.id);
                            if (mapped.length)
                                vistasResolved = mapped;
                        }
                        catch (_error) {
                            // noop
                        }
                    }
                    if (actorEsSoloSuperAdmin && !accionesResolved.length) {
                        try {
                            const fallbackAcciones: any = await getParametrizacionWidgetBrandingAccionesPublico();
                            const rowsFallback = Array.isArray(fallbackAcciones?.acciones) ? fallbackAcciones.acciones : [];
                            const mapped = rowsFallback
                                .filter((a: any) => a?.estadoAccion !== false)
                                .map((a: any) => ({ id: String(a?._id || a?.id || ''), label: safeAccionEtiqueta(a?.etiquetas, String(a?.method || a?._id || '')), method: String(a?.method || '') }))
                                .filter((a: Accion) => a.id);
                            if (mapped.length)
                                accionesResolved = mapped;
                        }
                        catch (_error) {
                            // noop
                        }
                    }
                    // La recarga en tiempo real puede traer solo algunos bundles. Conservar los
                    // catálogos que no participaron en la actualización parcial.
                    if (rutasRes.status === 'fulfilled' || herenciasRes.status === 'fulfilled') {
                        setVistas(vistasResolved);
                    }
                    if (accionesRes.status === 'fulfilled' ||
                        herenciasRes.status === 'fulfilled' ||
                        selectsRes.status === 'fulfilled') {
                        setAcciones(accionesResolved);
                    }
                    if (herenciasRes.status === 'fulfilled') {
                        const herencias = pickArray(herenciasRes.value, ['herencias', 'data', 'items']);
                        setHerenciasUsuario(herencias);
                        herencias.forEach((h: any) => {
                            const heredaId = String(h?.heredaGlobal?._id || h?.heredaGlobal || '').trim();
                            if (!heredaId || heredaOptionsMap.has(heredaId))
                                return;
                            const vCount = Array.isArray(h?.vistas) ? h.vistas.length : 0;
                            const aCount = Array.isArray(h?.acciones) ? h.acciones.length : 0;
                            const tenantGlobalId = String(h?.tenantGlobal?._id ||
                                h?.tenantGlobal?.id ||
                                h?.tenantGlobal ||
                                '').trim();
                            const tenantCorporativoId = String(h?.tenantCorporativo?._id ||
                                h?.tenantCorporativo?.id ||
                                h?.tenantCorporativo ||
                                '').trim();
                            const tenantLabel = tenantGlobalId
                                ? `TG:${tenantGlobalId}${tenantCorporativoId ? ` | TC:${tenantCorporativoId}` : ''}`
                                : 'TG:-';
                            const fuente = String(h?.fuenteHerencia || h?.fuente || '').toLowerCase();
                            const tenantSuperRef = String(h?.tenantSuperTenant?._id ||
                                h?.tenantSuperTenant ||
                                h?.tenantSuperAdmin?._id ||
                                h?.tenantSuperAdmin ||
                                '').trim();
                            const esScopeSuperAdmin = fuente.includes('superadmin') ||
                                fuente.includes('dios') ||
                                !!tenantSuperRef;
                            heredaScopeMap[heredaId] = esScopeSuperAdmin ? 'tenantSuperAdmin' : 'tenantGlobal';
                            const rolLabel = String(h?.rolId?.rol || '').trim();
                            const heredaLabel = rolLabel
                                ? `${rolLabel} | ${tenantLabel} | Vistas:${vCount} | Acciones:${aCount}`
                                : `${heredaId.slice(0, 8)}... | ${tenantLabel} | Vistas:${vCount} | Acciones:${aCount}`;
                            heredaOptionsMap.set(heredaId, {
                                id: heredaId,
                                label: heredaLabel,
                            });
                        });
                    }
                    if (reglasRes.status === 'fulfilled') {
                        const reglasPayload = reglasRes.value as {
                            meta?: {
                                dominioPlataforma?: string | null;
                            };
                            data?: unknown;
                        };
                        const metaDominio = String(reglasPayload?.meta?.dominioPlataforma || '').trim();
                        if (metaDominio)
                            setDominioPlataformaSistema(metaDominio);
                        const rows = pickArray(reglasRes.value, ['data', 'reglas', 'items']);
                        const contextoMap = new Map<string, ContextOption>();
                        const rulesMap: Record<string, any> = {};
                        setReglas(rows
                            .map((r: any) => {
                            const rid = resolveReglaPublicId(r);
                            const ridRaw = resolveReglaLegacyId(r);
                            if (rid)
                                rulesMap[rid] = r;
                            // Also index by ridRaw so lookups by raw _id work even when ridEncrypted differs
                            if (ridRaw && ridRaw !== rid)
                                rulesMap[ridRaw] = r;
                            const tenantRef = (Array.isArray(r?.generacionGlovallNvlRoles) && r.generacionGlovallNvlRoles[0]) ||
                                (Array.isArray(r?.generacionTenatGlobales) && r.generacionTenatGlobales[0]) ||
                                '';
                            const platformFlag = r?.securityPlatform === true ? 'DIOS' : 'TENANT';
                            const rolMabs = String(tenantRef?.rolesMabs?.rol ||
                                (Array.isArray(tenantRef?.rolesMabs) ? tenantRef.rolesMabs[0]?.rol : '') ||
                                '').trim();
                            const tenantLabel = rolMabs ||
                                String(tenantRef?._id || tenantRef || '').trim() ||
                                `Regla ${ridRaw.slice(0, 8) || rid.slice(0, 8)}`;
                            const base = r?.nombre || r?.name || r?.titulo || `Tenant ${tenantLabel}`;
                            const ctx = Array.isArray(r?.contextoDefi) ? r.contextoDefi : [];
                            ctx.forEach((c: any) => {
                                const cid = String(c?._id || c || '').trim();
                                if (!cid || contextoMap.has(cid))
                                    return;
                                const cname = String(c?.contexto || c?.name || c?.nombre || cid);
                                const tipoCtx = String(c?.contexto || c?.tipoContexto || '').trim();
                                contextoMap.set(cid, { id: cid, label: `${cname} | ${cid}`, tipoContexto: tipoCtx });
                            });
                            if (ridRaw && !heredaOptionsMap.has(ridRaw)) {
                                heredaOptionsMap.set(ridRaw, { id: ridRaw, label: `[REGLA] ${base} | ${ridRaw}` });
                                heredaScopeMap[ridRaw] = r?.securityPlatform === true ? 'tenantSuperAdmin' : 'tenantGlobal';
                            }
                            return rid ? { id: rid, label: `[${platformFlag}] ${base}` } : null;
                        })
                            .filter(Boolean) as ReglaOption[]);
                        setRuleCatalog(rulesMap);
                        setContextos(Array.from(contextoMap.values()));
                    }
                    setHeredaGlobalOptions(Array.from(heredaOptionsMap.values()));
                    setHeredaGlobalScopeById(heredaScopeMap);
                    if (contextosRes.status === 'fulfilled') {
                        const rows = pickArray(contextosRes.value, ['data', 'contextos', 'items']);
                        const fromApi = rows
                            .filter((c: any) => c?.estado !== false)
                            .map((c: any) => {
                            const id = String(c?._id || c?.iud || '').trim();
                            const nombre = String(c?.contexto || c?.name || c?.nombre || id);
                            const tipoCtx = String(c?.contexto || '').trim();
                            return id ? { id, label: `${nombre} | ${id}`, tipoContexto: tipoCtx } : null;
                        })
                            .filter(Boolean) as ContextOption[];
                        if (fromApi.length)
                            setContextos(fromApi);
                    }
                    if (jerarquiaRes.status === 'fulfilled') {
                        const rows = pickArray(jerarquiaRes.value, ['data', 'rutas', 'items']);
                        setRutasJerarquia(rows as NodoRuta[]);
                    }
                    if (!isBackground && !options?.bundles) {
                        const deferred = [...ALL_HYDRATE_BUNDLES].filter((b) => !hydrateBundlesLoadedRef.current.has(b));
                        if (deferred.length) {
                            if (hydrateDeferredRef.current)
                                clearTimeout(hydrateDeferredRef.current);
                            hydrateDeferredRef.current = setTimeout(() => {
                                void hydrateData({ bundles: new Set(deferred) });
                            }, 300);
                        }
                    }
                }
                catch (error: any) {
                    if (!isBackground) {
                        toast.error(error?.message || 'No se pudo cargar contexto de gobernanza');
                    }
                }
                finally {
                    if (!isBackground)
                        setLoadingData(false);
                }
            })();
            hydrateSessionRef.current.promise = task;
            try {
                await task;
            }
            finally {
                if (hydrateSessionRef.current.promise === task) {
                    hydrateSessionRef.current.promise = null;
                    hydrateSessionRef.current.finishedAt = Date.now();
                }
            }
        };
        return ejecutar(...args);
    };
    return { hydrateData };
}

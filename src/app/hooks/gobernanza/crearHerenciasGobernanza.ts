/** @module Eventos y sincronizacion de herencias. */
import { toastErrorConTransaccion, toastTransaccionDesdePayload, type TransaccionResumen } from "@/app/hooks/gobernanza/support/gobernanzaTransaccionToast";
import { getConfigTenantReglasGlobalesDelta, getPermisosCreacionAdminTenantCorporativos, getPermisosCreacionAdminTenantGlobal2, getPermisosCreacionAdminTenantGlobal3, getPermisosCreacionAdminTenantGlobal5 } from "@/app/services/admin/parametrosGobernanzaService";
import { resolveReglaLegacyId, resolveReglaPublicId } from "@/app/services/gobernanza/support/gobernanzaReglaEntityId";
import { REGLA_SA_SYNTH_PREFIX, TENANT_SUPERADMIN_SCOPE_PREFIX } from "@/app/services/gobernanza/support/parametrosGobernanzaConstants";
import { fetchReglasTenantCached, invalidarReglasCache } from "@/app/services/gobernanza/support/parametrosGobernanzaHydrate";
import { type Accion, type CatalogSelection, type ContextOption, type GenericSelectOption, type NodoRuta, type PermisoItem, type ReglaOption, type TenantCorporativoOption, type TenantGlobal, type Vista, type VistaItem, alignSelectionToCatalogIds, buildGroupedVistas, buildSuiteSummaryLabel, buildVistaLocationMap, findReglaPlataformaPorSuperAdmin, findReglasPorTenantSuperAdmin, getEntityId, getEntityLabel, idsPermisoRefsCoinciden, isTenantSuperAdminScopeOption, normalizePermisoRefId, pickArray, resolveContextoIdFromRegla, resolveTenantSuperAdminIdForHerenciaSelect, toMongoIdQueryParam } from "@/app/services/gobernanza/support/parametrosGobernanzaPureHelpers";
import { esHerenciaBaseSa } from "@/app/services/gobernanza/herenciaBaseSa";
import { comoLista, leerProp } from "@/app/services/gobernanza/support/objetoAbiertoGobernanza";
import type { ActorTenantGlobal, CatalogoReglas, DeltaReglaGobernanza, FilaApi, HerenciaGobernanza, HerenciasAsociadasPorId, InfoSincronizacionHerencia, ReglaGobernanza } from "@/app/services/gobernanza/support/gobernanzaTiposCompartidos";
import { isOpaqueDocumentId } from "@/app/utils/entityPublicId";
import React from "react";
import { toast } from "react-toastify";
/** Eventos y sincronizacion de herencias. */
export function crearHerenciasGobernanza(getContext: () => {
    getFieldValue: (endpointId: string, key: string) => string;
    tenantGlobalActor: ActorTenantGlobal;
    getTenantGlobalOptions: (endpointId: string) => TenantGlobal[];
    setFieldValue: (endpointId: string, key: string, value: string) => void;
    setSyncRunningByEndpoint: React.Dispatch<React.SetStateAction<Record<string, boolean>>>;
    setSyncInfoByEndpoint: React.Dispatch<React.SetStateAction<Record<string, InfoSincronizacionHerencia>>>;
    PERM_ADMIN_TENANT_GLOBAL_ACTUALIZAR_IDS: Set<string>;
    getPermisosCatalog: (endpointId: string, ruleIdOverride?: string, deltaOverride?: Record<string, unknown>) => {
        vistasCatalogo: Vista[];
        accionesCatalogo: Accion[];
    };
    setCatalogSelectionFor: (endpointId: string, next: CatalogSelection) => void;
    herenciaAsociadaDataByEndpoint: Record<string, HerenciasAsociadasPorId>;
    setPermisos: (endpointId: string, value: PermisoItem[]) => void;
    ruleCatalog: CatalogoReglas;
    setHerenciaAsociadaOptionsByEndpoint: React.Dispatch<React.SetStateAction<Record<string, GenericSelectOption[]>>>;
    setHerenciaAsociadaDataByEndpoint: React.Dispatch<React.SetStateAction<Record<string, HerenciasAsociadasPorId>>>;
    rutasJerarquia: NodoRuta[];
    tenantGlobales: TenantGlobal[];
    resolveTenantGlobalIdFromRule: (rule: Record<string, unknown>) => string;
    snapshotHerenciaPermisos: (row: Record<string, unknown>) => string;
    resolveSaIdCanonicoParaReglas: (saId: string) => string;
    resolveSaIdsEquivalentes: (saId: string) => Set<string>;
    resolveRolSaReglasGlobales: (saId?: string) => string;
    setRuleCatalog: React.Dispatch<React.SetStateAction<CatalogoReglas>>;
    setReglas: React.Dispatch<React.SetStateAction<ReglaOption[]>>;
    loadRuleCatalogParaAlcance: (endpointId: string) => Promise<CatalogoReglas>;
    setTenantCorpLoadingByEndpoint: React.Dispatch<React.SetStateAction<Record<string, boolean>>>;
    setTenantCorpErrorByEndpoint: React.Dispatch<React.SetStateAction<Record<string, string>>>;
    setTenantCorporativos: React.Dispatch<React.SetStateAction<TenantCorporativoOption[]>>;
    consultaReglasGlobalesRamaCorporativo: (_endpointId: string) => boolean;
    setLoadingDeltaByEndpoint: React.Dispatch<React.SetStateAction<Record<string, boolean>>>;
    setDeltaByEndpoint: React.Dispatch<React.SetStateAction<Record<string, DeltaReglaGobernanza>>>;
    contextos: ContextOption[];
    buildCatalogSelectionFromReglaGlobal: (rule: Record<string, unknown>) => CatalogSelection;
}) {
    const runHerenciaSyncCheck = (...args: Parameters<((endpointId: string, sincronizar: boolean) => Promise<void>)>) => {
        const { getFieldValue, tenantGlobalActor, getTenantGlobalOptions, setFieldValue, setSyncRunningByEndpoint, setSyncInfoByEndpoint, PERM_ADMIN_TENANT_GLOBAL_ACTUALIZAR_IDS, getPermisosCatalog, setCatalogSelectionFor } = getContext();
        const ejecutar = async (endpointId: string, sincronizar: boolean) => {
            try {
                let tenantGlobalSelection = getFieldValue(endpointId, 'tenantGlobal').trim();
                const tenantCorporativoId = getFieldValue(endpointId, 'tenantCorporativo').trim();
                const esTenantSuperAdmin = !!String(tenantGlobalActor?.tenantSuperAdminId || '').trim();
                if (!tenantGlobalSelection && esTenantSuperAdmin) {
                    const options = getTenantGlobalOptions(endpointId);
                    const firstTenantId = String(options?.[0]?.id || '').trim();
                    if (firstTenantId) {
                        tenantGlobalSelection = firstTenantId;
                        setFieldValue(endpointId, 'tenantGlobal', firstTenantId);
                        await fetchHerenciasAsociadasByTenantGlobal(endpointId, firstTenantId);
                    }
                }
                if (!tenantGlobalSelection && !esTenantSuperAdmin) {
                    toast.error('Selecciona tenant global antes de validar sincronizacion');
                    return;
                }
                const tenantGlobalId = isTenantSuperAdminScopeOption(tenantGlobalSelection) ? '' : tenantGlobalSelection;
                setSyncRunningByEndpoint((prev) => ({ ...prev, [endpointId]: true }));
                const qs = new URLSearchParams();
                if (tenantGlobalId)
                    qs.set('tenantGlobal', tenantGlobalId);
                if (tenantCorporativoId)
                    qs.set('tenantCorporativo', tenantCorporativoId);
                if (isTenantSuperAdminScopeOption(tenantGlobalSelection)) {
                    const saPicked = tenantGlobalSelection.slice(TENANT_SUPERADMIN_SCOPE_PREFIX.length).trim();
                    if (saPicked) {
                        qs.set('tenantSuperTenant', toMongoIdQueryParam(saPicked));
                        qs.set('incluirSuperAdmin', 'true');
                    }
                }
                if (sincronizar)
                    qs.set('sincronizar', 'true');
                const payload = await getPermisosCreacionAdminTenantGlobal2(qs);
                setSyncInfoByEndpoint((prev) => ({ ...prev, [endpointId]: payload }));
                if (tenantGlobalSelection) {
                    await fetchHerenciasAsociadasByTenantGlobal(endpointId, tenantGlobalSelection, null, { notify: true });
                }
                if (!sincronizar) {
                    toast.success('Validación de rutas completada (solo lectura, sin transacción de escritura).');
                }
                if (sincronizar) {
                    toastTransaccionDesdePayload(leerProp(payload, 'transaccionResumen') as TransaccionResumen | undefined, 'Sincronización ejecutada (sin cambios pendientes en base de datos).');
                    // Tras sincronizar: solo refrescar selección en UI (GET). El PUT se ejecuta al pulsar Guardar en la tarjeta actualizar.
                    if (PERM_ADMIN_TENANT_GLOBAL_ACTUALIZAR_IDS.has(endpointId)) {
                        const herenciaId = getFieldValue(endpointId, 'herenciaAsociada').trim();
                        if (herenciaId) {
                            const { vistasCatalogo, accionesCatalogo } = getPermisosCatalog(endpointId);
                            const todasVistas = vistasCatalogo.map((v) => v.id);
                            const todasAcciones = accionesCatalogo.map((a) => a.id);
                            setCatalogSelectionFor(endpointId, { vistas: todasVistas, acciones: todasAcciones });
                            applyHerenciaAsociadaSelection(endpointId, herenciaId);
                        }
                    }
                }
            }
            catch (error: unknown) {
                if (!toastErrorConTransaccion(error)) {
                    toast.error(String((error as Error | undefined)?.message || 'No se pudo ejecutar la sincronizacion'));
                }
            }
            finally {
                setSyncRunningByEndpoint((prev) => ({ ...prev, [endpointId]: false }));
            }
        };
        return ejecutar(...args);
    };
    const applyHerenciaAsociadaSelection = (...args: Parameters<((endpointId: string, herenciaId: string, byIdOverride?: HerenciasAsociadasPorId) => void)>) => {
        const { herenciaAsociadaDataByEndpoint, setCatalogSelectionFor, setPermisos } = getContext();
        const ejecutar = (endpointId: string, herenciaId: string, 
        /** Mapa recién obtenido del GET (evita leer state obsoleto justo después de setHerenciaAsociadaDataByEndpoint). */
        byIdOverride?: HerenciasAsociadasPorId) => {
            const byId = byIdOverride || herenciaAsociadaDataByEndpoint[endpointId] || {};
            const row = byId[herenciaId];
            if (!row) {
                setCatalogSelectionFor(endpointId, { vistas: [], acciones: [] });
                setPermisos(endpointId, [{ vistaId: '', accionId: [] }]);
                return;
            }
            const vistasIds = Array.isArray(row?.vistas)
                ? row.vistas.map((v) => normalizePermisoRefId(v)).filter(Boolean)
                : [];
            const accionesIds = Array.isArray(row?.acciones)
                ? row.acciones.map((a) => normalizePermisoRefId(a)).filter(Boolean)
                : [];
            setCatalogSelectionFor(endpointId, {
                vistas: vistasIds,
                acciones: accionesIds,
            });
            const permisos = vistasIds.map((vistaId: string) => ({
                vistaId,
                accionId: accionesIds,
            }));
            setPermisos(endpointId, permisos.length ? permisos : [{ vistaId: '', accionId: [] }]);
        };
        return ejecutar(...args);
    };
    const fetchHerenciasAsociadasByTenantGlobal = (...args: Parameters<((endpointId: string, tenantGlobalId: string, ruleCatalogSnapshot?: CatalogoReglas | null, options?: {
        notify?: boolean;
        usuarioId?: string;
    }) => Promise<string>)>) => {
        const { ruleCatalog, setHerenciaAsociadaOptionsByEndpoint, setHerenciaAsociadaDataByEndpoint, setFieldValue, tenantGlobalActor, rutasJerarquia, tenantGlobales, PERM_ADMIN_TENANT_GLOBAL_ACTUALIZAR_IDS, resolveTenantGlobalIdFromRule, getFieldValue, herenciaAsociadaDataByEndpoint, snapshotHerenciaPermisos } = getContext();
        const ejecutar = async (endpointId: string, tenantGlobalId: string, ruleCatalogSnapshot?: CatalogoReglas | null, options?: {
            notify?: boolean;
            usuarioId?: string;
        }): Promise<string> => {
            const notify = options?.notify === true;
            const usuarioFiltro = String(options?.usuarioId || '').trim();
            try {
                const catalogForRules = ruleCatalogSnapshot ?? ruleCatalog;
                const tgSelection = String(tenantGlobalId || '').trim();
                if (!tgSelection) {
                    setHerenciaAsociadaOptionsByEndpoint((prev) => ({ ...prev, [endpointId]: [] }));
                    setHerenciaAsociadaDataByEndpoint((prev) => ({ ...prev, [endpointId]: {} }));
                    setFieldValue(endpointId, 'herenciaAsociada', '');
                    return '';
                }
                const isTsaScope = isTenantSuperAdminScopeOption(tgSelection);
                const tg = isTsaScope ? '' : tgSelection;
                const qs = new URLSearchParams();
                if (tg)
                    qs.set('tenantGlobal', tg);
                if (tg)
                    qs.set('incluirSuperAdmin', 'false');
                if (isTsaScope) {
                    const saPicked = tgSelection.slice(TENANT_SUPERADMIN_SCOPE_PREFIX.length).trim();
                    if (saPicked) {
                        qs.set('tenantSuperTenant', toMongoIdQueryParam(saPicked));
                        qs.set('incluirSuperAdmin', 'true');
                    }
                }
                qs.set('soloActivos', 'true');
                const res: Record<string, unknown> = await getPermisosCreacionAdminTenantGlobal3(qs);
                let rows: HerenciaGobernanza[] = pickArray(res, ['data', 'items', 'herencias']).filter((row) => {
                    if (!tg)
                        return true;
                    const rowTg = getEntityId(row?.tenantGlobal);
                    return rowTg === tg;
                });
                if (isTsaScope) {
                    const saPicked = tgSelection.slice(TENANT_SUPERADMIN_SCOPE_PREFIX.length).trim();
                    if (saPicked) {
                        rows = rows.filter((row) => idsPermisoRefsCoinciden(row?.tenantSuperTenant, saPicked));
                    }
                }
                // Crear Herencia SA trabaja solo con la rama SuperAdmin: se excluyen las herencias de tenant global.
                if (endpointId === 'perm-admin-tenant-global' && isTsaScope) {
                    rows = rows.filter((row) => !getEntityId(row?.tenantGlobal));
                }
                // Con un usuario elegido solo se listan las herencias a su nombre.
                if (usuarioFiltro) {
                    rows = rows.filter((row) => idsPermisoRefsCoinciden(row?.usuarioId, usuarioFiltro));
                }
                const byId: HerenciasAsociadasPorId = {};
                const actorTgScope = String(tenantGlobalActor?.tenantGlobalId || '').trim();
                const esTgScope = !isTsaScope && !!actorTgScope;
                const { byId: vistaLocationMap, byPath: vistaByPath } = buildVistaLocationMap(rutasJerarquia);
                const options = rows
                    .map((row) => {
                    const id = getEntityId(row);
                    if (!id)
                        return null;
                    byId[id] = row;
                    const vCount = Array.isArray(row?.vistas) ? row.vistas.length : 0;
                    const aCount = Array.isArray(row?.acciones) ? row.acciones.length : 0;
                    // Omitir herencias sin vistas parametrizadas
                    if (vCount === 0)
                        return null;
                    const tc = getEntityId(row?.tenantCorporativo);
                    const tcLabel = getEntityLabel(row?.tenantCorporativo);
                    const tgId = getEntityId(row?.tenantGlobal);
                    const tgFromState = tenantGlobales.find((t) => String(t.id || '').trim() === tgId);
                    const tgLabelBase = tgFromState
                        ? String(tgFromState.label || '').trim().split('|')[0].trim()
                        : getEntityLabel(row?.tenantGlobal);
                    const tgDisplay = tgLabelBase || tgId.slice(-8) || id.slice(-8);
                    const vistasDetalle: VistaItem[] = comoLista(row?.vistas)
                        .map((vista) => ({
                        id: getEntityId(vista),
                        label: String(leerProp(vista, 'name') || leerProp(vista, 'path') || getEntityId(vista)).trim(),
                        path: String(leerProp(vista, 'path') || '').trim(),
                    }))
                        .filter((vista: VistaItem) => vista.id);
                    const { suiteGroups, sinSuite } = buildGroupedVistas(vistasDetalle, vistaLocationMap, vistaByPath);
                    const suiteSummary = buildSuiteSummaryLabel(suiteGroups, sinSuite.length);
                    const tcDisplay = tcLabel || (tc ? tc.slice(-6) : '');
                    if (esTgScope) {
                        return {
                            id,
                            label: `${tgDisplay}${tcDisplay ? ` | TC:${tcDisplay}` : ''} | Suites:${suiteSummary} | V:${vCount} A:${aCount}`,
                            meta: {
                                suiteSummary,
                                tenantGlobalLabel: tgDisplay,
                                tenantCorporativoLabel: tcDisplay,
                            },
                        };
                    }
                    const fuente = String(row?.fuenteHerencia || 'tenantGlobal').trim();
                    if (endpointId === 'perm-admin-tenant-global-desactivar' && fuente !== 'tenantGlobal')
                        return null;
                    const rol = String(leerProp(row, 'rolId', 'rol') || leerProp(row, 'rolId', '_id') || row?.rolId || 'SIN_ROL').trim();
                    // La herencia base SA guarda el rol de quien la registró (p. ej. DIOS), no el del tenant que la recibe.
                    const rolTxt = esHerenciaBaseSa(row) ? `Registrada por:${rol}` : `Rol:${rol}`;
                    const usuario = String(leerProp(row, 'usuarioId', 'nombre') || leerProp(row, 'usuarioId', 'name') || leerProp(row, 'usuarioId', '_id') || '-').trim();
                    const fuenteTxt = fuente === 'tenantSuperAdmin' ? '[SUPERADMIN]' : fuente === 'regla' ? '[REGLA PARAM]' : '[TENANT]';
                    return {
                        id,
                        label: `${fuenteTxt} ${tgDisplay}${tcDisplay ? ` | TC:${tcDisplay}` : ''} | Suites:${suiteSummary} | ${rolTxt} | V:${vCount} A:${aCount}`,
                        meta: {
                            suiteSummary,
                            tenantGlobalLabel: tgDisplay,
                            tenantCorporativoLabel: tcDisplay,
                            fuenteHerencia: fuenteTxt,
                            usuario,
                        },
                    };
                })
                    .filter(Boolean) as GenericSelectOption[];
                const mergedOptions: GenericSelectOption[] = [...options];
                const tieneHerenciaPersistida = rows.some((row) => {
                    const id = getEntityId(row);
                    if (!id)
                        return false;
                    const vCount = Array.isArray(row?.vistas) ? row.vistas.length : 0;
                    if (vCount === 0)
                        return false;
                    return String(row?.fuenteHerencia || 'tenantGlobal').trim() !== 'regla';
                });
                // Herencia persistida y reglas del catálogo son mutuamente excluyentes en el select.
                // Si ya existe herencia (SUPERADMIN / TENANT / CORP), no mezclar con `[REGLA CAT]`.
                const esHerenciaAdminGlobal = endpointId === 'perm-admin-tenant-global' ||
                    PERM_ADMIN_TENANT_GLOBAL_ACTUALIZAR_IDS.has(endpointId) ||
                    endpointId === 'perm-listar-herencias';
                if (esHerenciaAdminGlobal && tieneHerenciaPersistida) {
                    const persistedIds = new Set(options
                        .filter((opt) => {
                        const row = byId[opt.id];
                        return row && String(row?.fuenteHerencia || 'tenantGlobal').trim() !== 'regla';
                    })
                        .map((opt) => opt.id));
                    mergedOptions.splice(0, mergedOptions.length, ...options.filter((opt) => persistedIds.has(opt.id)));
                    Object.keys(byId).forEach((key) => {
                        if (!persistedIds.has(key))
                            delete byId[key];
                    });
                }
                else if (esHerenciaAdminGlobal) {
                    const jwtSa = String(tenantGlobalActor?.tenantSuperAdminId || '').trim();
                    const effectiveSa = resolveTenantSuperAdminIdForHerenciaSelect(tgSelection, tenantGlobales, jwtSa);
                    if (effectiveSa && Object.keys(catalogForRules || {}).length > 0) {
                        let reglas = findReglasPorTenantSuperAdmin(catalogForRules, effectiveSa).sort((a, b) => {
                            const pa = a?.securityPlatform === true ? 0 : a?.securityPlatform === false ? 1 : 2;
                            const pb = b?.securityPlatform === true ? 0 : b?.securityPlatform === false ? 1 : 2;
                            return pa - pb;
                        });
                        if (!isTsaScope && tgSelection) {
                            reglas = reglas.filter((r) => {
                                const tgRule = resolveTenantGlobalIdFromRule(r);
                                if (!tgRule)
                                    return true;
                                return tgRule === tgSelection;
                            });
                        }
                        if (usuarioFiltro) {
                            // Con un usuario elegido solo cuenta la regla parametrizada para él, no la del tenant principal.
                            reglas = reglas.filter((r) => comoLista(r?.usuariosAlcanceIds).some((u) => idsPermisoRefsCoinciden(u, usuarioFiltro)));
                        }
                        else if (!reglas.length) {
                            const plataforma = findReglaPlataformaPorSuperAdmin(catalogForRules, effectiveSa);
                            if (plataforma)
                                reglas = [plataforma];
                        }
                        const tgDisplay = (() => {
                            if (isTsaScope)
                                return `SA:${effectiveSa.slice(-8)}`;
                            const tSel = tenantGlobales.find((t) => String(t.id) === tgSelection);
                            if (tSel)
                                return String(tSel.label || '').trim().split('|')[0].trim() || tgSelection.slice(-8);
                            return effectiveSa.slice(-8);
                        })();
                        for (const regla of reglas) {
                            const rid = resolveReglaLegacyId(regla) || resolveReglaPublicId(regla);
                            if (!rid)
                                continue;
                            const syntheticId = `${REGLA_SA_SYNTH_PREFIX}${rid}`;
                            if (mergedOptions.some((o) => o.id === syntheticId))
                                continue;
                            const recursos = comoLista(regla?.recurso);
                            const accs = comoLista(regla?.accionesUsu);
                            if (!recursos.length && !accs.length)
                                continue;
                            const vistasDetalle: VistaItem[] = recursos
                                .map((vista) => {
                                const id = normalizePermisoRefId(vista);
                                if (!id)
                                    return null;
                                return {
                                    id,
                                    label: String(leerProp(vista, 'name') || leerProp(vista, 'path') || id).trim(),
                                    path: String(leerProp(vista, 'path') || '').trim(),
                                };
                            })
                                .filter((vista: VistaItem | null): vista is VistaItem => Boolean(vista?.id));
                            const vCount = vistasDetalle.length;
                            const aCount = accs.length;
                            const { suiteGroups, sinSuite } = buildGroupedVistas(vistasDetalle, vistaLocationMap, vistaByPath);
                            const suiteSummary = buildSuiteSummaryLabel(suiteGroups, sinSuite.length);
                            const ruleLabel = String(regla?.nombre || regla?.name || rid.slice(-8)).trim();
                            byId[syntheticId] = {
                                _id: syntheticId,
                                fuenteHerencia: 'regla',
                                vistas: recursos.map((v) => {
                                    const id = normalizePermisoRefId(v);
                                    return id
                                        ? { _id: id, name: leerProp(v, 'name'), path: leerProp(v, 'path'), iud: leerProp(v, 'iud') }
                                        : v;
                                }).filter((v) => normalizePermisoRefId(v)),
                                acciones: accs.map((a) => {
                                    const id = normalizePermisoRefId(a);
                                    return id
                                        ? { _id: id, etiquetas: leerProp(a, 'etiquetas'), method: leerProp(a, 'method'), iud: leerProp(a, 'iud') }
                                        : a;
                                }).filter((a) => normalizePermisoRefId(a)),
                            };
                            mergedOptions.push({
                                id: syntheticId,
                                label: `[REGLA CAT] ${ruleLabel} | ${tgDisplay} | Suites:${suiteSummary} | V:${vCount} A:${aCount}`,
                                meta: {
                                    suiteSummary,
                                    tenantGlobalLabel: tgDisplay,
                                    tenantCorporativoLabel: '',
                                    fuenteHerencia: '[REGLA CAT]',
                                    usuario: '',
                                },
                            });
                        }
                    }
                }
                const current = getFieldValue(endpointId, 'herenciaAsociada').trim();
                const nextId = !current || !mergedOptions.some((o) => o.id === current) ? mergedOptions[0]?.id || '' : current;
                const prevMapHerencia = herenciaAsociadaDataByEndpoint[endpointId] || {};
                const oldSnap = nextId ? snapshotHerenciaPermisos(prevMapHerencia[nextId]) : '';
                const newSnap = nextId ? snapshotHerenciaPermisos(byId[nextId]) : '';
                const permisosCambiaronEnServidor = Boolean(nextId && oldSnap && newSnap && oldSnap !== newSnap);
                setHerenciaAsociadaOptionsByEndpoint((prev) => ({ ...prev, [endpointId]: mergedOptions }));
                setHerenciaAsociadaDataByEndpoint((prev) => ({ ...prev, [endpointId]: byId }));
                setFieldValue(endpointId, 'herenciaAsociada', nextId);
                if (nextId)
                    applyHerenciaAsociadaSelection(endpointId, nextId, byId);
                if (permisosCambiaronEnServidor) {
                    toast.success('La herencia cambió en servidor; se aplicó la asignación nueva en vistas y acciones.');
                }
                else if (notify) {
                    if (mergedOptions.length) {
                        toast.success(`${mergedOptions.length} herencia(s)/regla(s) disponibles para el alcance seleccionado.`);
                    }
                    else {
                        toast.warning('No hay herencias ni reglas en catálogo para este alcance.');
                    }
                }
                return nextId;
            }
            catch (error: unknown) {
                const msg = String((error as Error | undefined)?.message || 'No se pudieron cargar herencias asociadas').trim();
                if (notify)
                    toast.error(msg);
                setHerenciaAsociadaOptionsByEndpoint((prev) => ({ ...prev, [endpointId]: [] }));
                setHerenciaAsociadaDataByEndpoint((prev) => ({ ...prev, [endpointId]: {} }));
                setFieldValue(endpointId, 'herenciaAsociada', '');
                return '';
            }
        };
        return ejecutar(...args);
    };
    const refreshReglasCatalogoPorSaActualizar = (...args: Parameters<((endpointId: string, saId: string) => Promise<{
        rulesMap: CatalogoReglas;
        options: ReglaOption[];
    }>)>) => {
        const { resolveSaIdCanonicoParaReglas, resolveSaIdsEquivalentes, resolveRolSaReglasGlobales, setRuleCatalog, setReglas } = getContext();
        const ejecutar = async (endpointId: string, saId: string): Promise<{
            rulesMap: CatalogoReglas;
            options: ReglaOption[];
        }> => {
            const empty = { rulesMap: {} as CatalogoReglas, options: [] as ReglaOption[] };
            if (endpointId !== 'tenant-actualizar-global-reglas')
                return empty;
            const saCanon = resolveSaIdCanonicoParaReglas(saId) || String(saId || '').trim();
            if (!saCanon)
                return empty;
            // Operación de refresco explícito: limpiar cache para ver datos actualizados.
            invalidarReglasCache();
            const variantes = [...resolveSaIdsEquivalentes(saCanon)];
            const saQueries = [
                ...variantes,
                saCanon,
                ...variantes.filter((id) => isOpaqueDocumentId(id)),
            ].filter((id, idx, arr) => id && arr.indexOf(id) === idx);
            const fetchRows = async (): Promise<FilaApi[]> => {
                let respondio = false;
                let ultimoError: unknown;
                for (const saQuery of saQueries) {
                    try {
                        const res: unknown = await fetchReglasTenantCached({
                            tenantSuperTenant: toMongoIdQueryParam(saQuery),
                        });
                        const rows = pickArray(res, ['data', 'reglas', 'items']);
                        respondio = true;
                        if (rows.length)
                            return rows;
                    }
                    catch (error) {
                        ultimoError = error; // se intenta la siguiente variante de id
                    }
                }
                // El id fijo evita repetir el aviso cada vez que el efecto vuelve a consultar.
                if (!respondio && ultimoError) {
                    toast.error(`No se pudieron cargar las reglas: ${(ultimoError as Error)?.message || 'error desconocido'}`, { toastId: 'reglas-por-sa' });
                }
                else {
                    toast.warning('El SuperAdmin seleccionado no tiene reglas activas.', { toastId: 'reglas-por-sa' });
                }
                return [];
            };
            try {
                const rows = await fetchRows();
                if (!rows.length)
                    return empty;
                const rulesMap: CatalogoReglas = {};
                const nuevasOpciones: ReglaOption[] = [];
                const rolSaSeleccionado = resolveRolSaReglasGlobales(saId).replace(/_/g, ' ');
                rows.forEach((r: ReglaGobernanza) => {
                    const rid = resolveReglaPublicId(r);
                    const ridRaw = resolveReglaLegacyId(r);
                    if (rid) {
                        rulesMap[rid] = r;
                        const platformFlag = rolSaSeleccionado || (r?.securityPlatform === true ? 'DIOS' : 'TENANT');
                        const base = r?.nombre || r?.name || r?.titulo || `Regla ${ridRaw.slice(0, 8) || rid.slice(0, 8)}`;
                        nuevasOpciones.push({ id: rid, label: `[${platformFlag}] ${base}` });
                    }
                    if (ridRaw && ridRaw !== rid)
                        rulesMap[ridRaw] = r;
                });
                setRuleCatalog((prev) => ({ ...prev, ...rulesMap }));
                if (nuevasOpciones.length) {
                    setReglas((prev) => {
                        const byId = new Map(prev.map((x) => [x.id, x]));
                        nuevasOpciones.forEach((o) => byId.set(o.id, o));
                        return Array.from(byId.values());
                    });
                }
                return { rulesMap, options: nuevasOpciones };
            }
            catch {
                return empty;
            }
        };
        return ejecutar(...args);
    };
    const fetchHerenciasConReglasParaTenant = (...args: Parameters<((endpointId: string, tenantGlobalId: string, opts?: {
        notify?: boolean;
        successToastReglas?: boolean;
        usuarioId?: string;
    }) => void)>) => {
        const { loadRuleCatalogParaAlcance, setRuleCatalog } = getContext();
        const ejecutar = (endpointId: string, tenantGlobalId: string, opts?: {
            notify?: boolean;
            successToastReglas?: boolean;
            usuarioId?: string;
        }) => {
            void (async () => {
                try {
                    const rulesMap = await loadRuleCatalogParaAlcance(endpointId);
                    if (Object.keys(rulesMap).length) {
                        setRuleCatalog((prev) => ({ ...prev, ...rulesMap }));
                        if (opts?.successToastReglas) {
                            toast.success(`Reglas cargadas para el alcance (${Object.keys(rulesMap).length}).`);
                        }
                    }
                    await fetchHerenciasAsociadasByTenantGlobal(endpointId, tenantGlobalId, rulesMap, {
                        notify: opts?.notify ?? false,
                        usuarioId: opts?.usuarioId,
                    });
                }
                catch (err: unknown) {
                    if (opts?.notify !== false) {
                        toast.error(String((err as Error | undefined)?.message || 'No se pudo cargar reglas y herencias del tenant'));
                    }
                    try {
                        await fetchHerenciasAsociadasByTenantGlobal(endpointId, tenantGlobalId, null, {
                            notify: opts?.notify ?? false,
                        });
                    }
                    catch {
                        /* ya notificado arriba */
                    }
                }
            })();
        };
        return ejecutar(...args);
    };
    const fetchTenantGlobalesFromHerenciasJwt = (...args: Parameters<(() => Promise<TenantGlobal[]>)>) => {
        const ejecutar = async (): Promise<TenantGlobal[]> => {
            try {
                const res: unknown = await getPermisosCreacionAdminTenantGlobal5();
                const rows = pickArray(res, ['data', 'items', 'herencias']);
                const byId = new Map<string, TenantGlobal>();
                rows.forEach((row) => {
                    const tgId = String(leerProp(row, 'tenantGlobal', '_id') || row?.tenantGlobal || '').trim();
                    if (!tgId)
                        return;
                    if (byId.has(tgId))
                        return;
                    const tgLabel = String(leerProp(row, 'tenantGlobal', 'label') || leerProp(row, 'tenantGlobal', 'nombre') || leerProp(row, 'tenantGlobal', 'name') || '').trim();
                    byId.set(tgId, {
                        id: tgId,
                        label: tgLabel ? `${tgLabel} | ${tgId}` : tgId,
                        corporativo: String(leerProp(row, 'tenantGlobal', 'corporativo') || '').trim(),
                        tenantSuperAdmin: String(leerProp(row, 'tenantGlobal', 'tenantSuperAdmin') || '').trim() || undefined,
                        tenantGlobalAdmin: String(leerProp(row, 'tenantGlobal', 'tenantGlobalAdmin') || '').trim() || undefined,
                    });
                });
                return Array.from(byId.values());
            }
            catch {
                return [];
            }
        };
        return ejecutar(...args);
    };
    const fetchTenantCorporativosByGlobal = (...args: Parameters<((endpointId: string, tenantGlobalId: string) => Promise<void>)>) => {
        const { setTenantCorpLoadingByEndpoint, setTenantCorpErrorByEndpoint, setTenantCorporativos } = getContext();
        const ejecutar = async (endpointId: string, tenantGlobalId: string) => {
            const tg = tenantGlobalId.trim();
            if (!tg)
                return;
            try {
                setTenantCorpLoadingByEndpoint((prev) => ({ ...prev, [endpointId]: true }));
                setTenantCorpErrorByEndpoint((prev) => ({ ...prev, [endpointId]: '' }));
                const response = await getPermisosCreacionAdminTenantCorporativos(tg);
                const rows = pickArray(response, ['data', 'items']);
                const mapped = rows
                    .map((row) => {
                    const id = String(row?.id || row?._id || row?.iud || '').trim();
                    const tenantGlobalRow = String(row?.tenantGlobalId ||
                        leerProp(row, 'tenantGlobal', '_id') ||
                        row?.tenantGlobal ||
                        tg).trim();
                    if (!id || !tenantGlobalRow)
                        return null;
                    const label = String(row?.label || row?.name || row?.nombre || id).trim();
                    return { id, tenantGlobalId: tenantGlobalRow, label: `${label} | ${id}` };
                })
                    .filter(Boolean) as TenantCorporativoOption[];
                setTenantCorporativos((prev) => {
                    const keep = prev.filter((x) => x.tenantGlobalId !== tg);
                    const unique = new Map<string, TenantCorporativoOption>();
                    [...keep, ...mapped].forEach((item) => unique.set(`${item.tenantGlobalId}:${item.id}`, item));
                    return Array.from(unique.values());
                });
            }
            catch (error: unknown) {
                const message = String((error as Error | undefined)?.message || 'No se pudo cargar tenant corporativo').trim();
                setTenantCorpErrorByEndpoint((prev) => ({ ...prev, [endpointId]: message }));
                toast.error(message);
            }
            finally {
                setTenantCorpLoadingByEndpoint((prev) => ({ ...prev, [endpointId]: false }));
            }
        };
        return ejecutar(...args);
    };
    const loadDeltaForRule = (...args: Parameters<((endpointId: string, ruleId: string) => Promise<void>)>) => {
        const { consultaReglasGlobalesRamaCorporativo, setLoadingDeltaByEndpoint, ruleCatalog, setDeltaByEndpoint, setRuleCatalog, contextos, setFieldValue, buildCatalogSelectionFromReglaGlobal, getPermisosCatalog, setCatalogSelectionFor } = getContext();
        const ejecutar = async (endpointId: string, ruleId: string) => {
            if (consultaReglasGlobalesRamaCorporativo(endpointId))
                return;
            setLoadingDeltaByEndpoint((prev) => ({ ...prev, [endpointId]: true }));
            const rule = ruleCatalog[ruleId];
            try {
                const res = await getConfigTenantReglasGlobalesDelta(ruleId);
                if (res?.ok && res?.data) {
                    const deltaPayload = res.data;
                    setDeltaByEndpoint((prev) => ({ ...prev, [endpointId]: deltaPayload }));
                    if (deltaPayload?.reglaActual && ruleId) {
                        setRuleCatalog((prev) => {
                            const current = prev[ruleId] || rule || {};
                            return {
                                ...prev,
                                [ruleId]: {
                                    ...current,
                                    recurso: Array.isArray(deltaPayload.reglaActual?.recurso)
                                        ? deltaPayload.reglaActual.recurso
                                        : current.recurso,
                                    accionesUsu: Array.isArray(deltaPayload.reglaActual?.accionesUsu)
                                        ? deltaPayload.reglaActual.accionesUsu
                                        : current.accionesUsu,
                                },
                            };
                        });
                    }
                    const ctxArr = Array.isArray(deltaPayload.contextoResuelto) ? deltaPayload.contextoResuelto : [];
                    const ctxId = resolveContextoIdFromRegla({ contextoDefi: ctxArr }, contextos);
                    if (ctxId)
                        setFieldValue(endpointId, 'contextoDefi', ctxId);
                    const ruleDoc = rule || ruleCatalog[ruleId];
                    if (ruleDoc) {
                        const rawSel = buildCatalogSelectionFromReglaGlobal({
                            ...ruleDoc,
                            recurso: [
                                ...(Array.isArray(ruleDoc?.recurso) ? ruleDoc.recurso : []),
                                ...(Array.isArray(deltaPayload?.reglaActual?.recurso) ? deltaPayload.reglaActual.recurso : []),
                            ],
                            accionesUsu: [
                                ...(Array.isArray(ruleDoc?.accionesUsu) ? ruleDoc.accionesUsu : []),
                                ...(Array.isArray(deltaPayload?.reglaActual?.accionesUsu)
                                    ? deltaPayload.reglaActual.accionesUsu
                                    : []),
                            ],
                        });
                        const { vistasCatalogo, accionesCatalogo } = getPermisosCatalog(endpointId, ruleId, deltaPayload);
                        setCatalogSelectionFor(endpointId, alignSelectionToCatalogIds(rawSel, vistasCatalogo, accionesCatalogo));
                    }
                }
                else {
                    toast.error('No se pudo verificar la regla del SA padre.', { toastId: 'verificacion-regla-sa' });
                }
            }
            catch (err: unknown) {
                const message = err && typeof err === 'object' && 'message' in err
                    ? String((err as {
                        message?: string;
                    }).message || '')
                    : 'No se pudo verificar la regla del SA padre';
                toast.error(message, { toastId: 'verificacion-regla-sa' });
            }
            finally {
                setLoadingDeltaByEndpoint((prev) => ({ ...prev, [endpointId]: false }));
            }
        };
        return ejecutar(...args);
    };
    return { runHerenciaSyncCheck, applyHerenciaAsociadaSelection, fetchHerenciasAsociadasByTenantGlobal, refreshReglasCatalogoPorSaActualizar, fetchHerenciasConReglasParaTenant, fetchTenantGlobalesFromHerenciasJwt, fetchTenantCorporativosByGlobal, loadDeltaForRule };
}

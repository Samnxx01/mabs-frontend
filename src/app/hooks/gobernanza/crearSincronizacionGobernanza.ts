/** @module Sincronizacion de catalogos y politicas padre. */
import { toastErrorConTransaccion, toastTransaccionDesdePayload } from "@/app/hooks/gobernanza/support/gobernanzaTransaccionToast";
import { conGuardiaRedireccion } from "@/app/router/redireccionRutasGuard";
import { getPermisosCreacionAdminTenantGlobal4, getTenantTipoSincronizarJerarquiaDiffPadre2, postTenantTipoSincronizarJerarquiaAplicarDiffPadre, postTenantTipoSincronizarJerarquiaCountersGlobales } from "@/app/services/admin/parametrosGobernanzaService";
import { type SaPosicionJerarquia } from "@/app/services/gobernanza/support/diosReglaAyudaHelpers";
import { resolveReglaLegacyId, resolveReglaPublicId } from "@/app/services/gobernanza/support/gobernanzaReglaEntityId";
import { REGLA_SA_SYNTH_PREFIX, TENANT_SUPERADMIN_SCOPE_PREFIX } from "@/app/services/gobernanza/support/parametrosGobernanzaConstants";
import { invalidarReglasCache, type HydrateBundle } from "@/app/services/gobernanza/support/parametrosGobernanzaHydrate";
import { computeRuleCatalogPermisosDigest, findReglasPorTenantSuperAdmin, isTenantSuperAdminScopeOption, normalizePermisoRefId, resolveTenantSuperAdminIdForHerenciaSelect, toMongoIdQueryParam, type GenericSelectOption, type TenantGlobal } from "@/app/services/gobernanza/support/parametrosGobernanzaPureHelpers";
import type { ActorTenantGlobal, CambioSincronizacionHerencia, CatalogoReglas, DiffPadreData, HerenciasAsociadasPorId, InformeSincronizacionHerencia, NuevaParametrizableSync, ReglaGobernanza } from "@/app/services/gobernanza/support/gobernanzaTiposCompartidos";
import { comoLista, comoObjeto, leerProp } from "@/app/services/gobernanza/support/objetoAbiertoGobernanza";
import type { TransaccionResumen } from "@/app/hooks/gobernanza/support/gobernanzaTransaccionToast";
import React from "react";
import { toast } from "react-toastify";
/** Eventos de sincronizacion con guardia de redireccion y feedback de presentacion. */
export function crearSincronizacionGobernanza(getContext: () => {
    getFieldValue: (endpointId: string, key: string) => string;
    actorEsTenantSuperAdmin: () => boolean;
    getTenantGlobalOptions: (endpointId: string) => TenantGlobal[];
    tenantGlobalActor: ActorTenantGlobal;
    setFieldValue: (endpointId: string, key: string, value: string) => void;
    herenciaAsociadaDataByEndpoint: Record<string, HerenciasAsociadasPorId>;
    herenciaAsociadaOptionsByEndpoint: Record<string, GenericSelectOption[]>;
    ruleCatalog: CatalogoReglas;
    ruleCatalogPermisosDigest: string;
    setReglasHerenciaSyncBusy: React.Dispatch<React.SetStateAction<boolean>>;
    loadRuleCatalogParaAlcance: (endpointId: string) => Promise<CatalogoReglas>;
    tenantGlobales: TenantGlobal[];
    resolveRolSaReglasGlobales: (saId?: string) => string;
    setRuleCatalog: React.Dispatch<React.SetStateAction<CatalogoReglas>>;
    fetchHerenciasAsociadasByTenantGlobal: (endpointId: string, tenantGlobalId: string, ruleCatalogSnapshot?: CatalogoReglas | null, options?: {
        notify?: boolean;
        usuarioId?: string;
    }) => Promise<string>;
    setReglasHerenciaSyncReport: React.Dispatch<React.SetStateAction<InformeSincronizacionHerencia | null>>;
    saJerarquiaPosicion: SaPosicionJerarquia;
    setCrearReglasJerarquiaSyncing: React.Dispatch<React.SetStateAction<boolean>>;
    setDiffPadreData: React.Dispatch<React.SetStateAction<DiffPadreData | null>>;
    setDiffPoliticasSel: React.Dispatch<React.SetStateAction<Set<string>>>;
    setDiffVistasSel: React.Dispatch<React.SetStateAction<Set<string>>>;
    setShowDiffPadreModal: React.Dispatch<React.SetStateAction<boolean>>;
    hydrateData: (options?: {
        force?: boolean;
        bundles?: Set<HydrateBundle>;
    }) => Promise<void>;
    resolveActiveReglasEndpointId: () => string | null;
    loadDeltaForRule: (endpointId: string, ruleId: string) => Promise<void>;
    diffPadreData: DiffPadreData | null;
    diffPoliticasSel: Set<string>;
    diffVistasSel: Set<string>;
    setAplicandoDiffPadre: React.Dispatch<React.SetStateAction<boolean>>;
}) {
    const sincronizarCatalogoReglasYHerencia = conGuardiaRedireccion((...args: Parameters<((endpointId: string) => Promise<void>)>) => {
        const { getFieldValue, actorEsTenantSuperAdmin, getTenantGlobalOptions, tenantGlobalActor, setFieldValue, herenciaAsociadaDataByEndpoint, herenciaAsociadaOptionsByEndpoint, ruleCatalog, ruleCatalogPermisosDigest, setReglasHerenciaSyncBusy, loadRuleCatalogParaAlcance, tenantGlobales, resolveRolSaReglasGlobales, setRuleCatalog, fetchHerenciasAsociadasByTenantGlobal, setReglasHerenciaSyncReport } = getContext();
        const ejecutar = async (endpointId: string) => {
            let tgSel = String(getFieldValue(endpointId, 'tenantGlobal') || '').trim();
            if (!tgSel && actorEsTenantSuperAdmin()) {
                const firstScope = getTenantGlobalOptions(endpointId).find((option) => isTenantSuperAdminScopeOption(String(option.id || '')));
                const fallbackScope = firstScope?.id ||
                    `${TENANT_SUPERADMIN_SCOPE_PREFIX}${String(tenantGlobalActor?.tenantSuperAdminId || '').trim()}`;
                if (fallbackScope && isTenantSuperAdminScopeOption(fallbackScope)) {
                    tgSel = fallbackScope;
                    setFieldValue(endpointId, 'tenantGlobal', fallbackScope);
                }
            }
            if (!tgSel) {
                toast.warning('Selecciona el tenant global (o alcance SuperAdmin) antes de sincronizar.');
                return;
            }
            const herenciaSeleccionadaId = String(getFieldValue(endpointId, 'herenciaAsociada') || '').trim();
            const herenciaSeleccionadaAntes = herenciaAsociadaDataByEndpoint[endpointId]?.[herenciaSeleccionadaId];
            const herenciaSeleccionadaOption = (herenciaAsociadaOptionsByEndpoint[endpointId] || [])
                .find((option) => String(option?.id || '').trim() === herenciaSeleccionadaId);
            if (!herenciaSeleccionadaId || !herenciaSeleccionadaAntes) {
                toast.warning('Selecciona primero la herencia o regla asociada al tenant que vas a sincronizar.');
                return;
            }
            const vistasAntes = comoLista(herenciaSeleccionadaAntes?.vistas).length;
            const accionesAntes = comoLista(herenciaSeleccionadaAntes?.acciones).length;
            const countAntes = Object.keys(ruleCatalog || {}).length;
            const digestAntes = ruleCatalogPermisosDigest;
            setReglasHerenciaSyncBusy(true);
            try {
                const syncQs = new URLSearchParams();
                const tenantGlobalReal = isTenantSuperAdminScopeOption(tgSel) ? '' : tgSel;
                const tenantCorporativoId = getFieldValue(endpointId, 'tenantCorporativo').trim();
                if (tenantGlobalReal)
                    syncQs.set('tenantGlobal', toMongoIdQueryParam(tenantGlobalReal));
                if (tenantCorporativoId)
                    syncQs.set('tenantCorporativo', toMongoIdQueryParam(tenantCorporativoId));
                if (isTenantSuperAdminScopeOption(tgSel)) {
                    const saPicked = tgSel.slice(TENANT_SUPERADMIN_SCOPE_PREFIX.length).trim();
                    if (saPicked)
                        syncQs.set('tenantSuperTenant', toMongoIdQueryParam(saPicked));
                }
                syncQs.set('soloActivos', 'true');
                syncQs.set('sincronizar', 'true');
                const syncPayload: unknown = await getPermisosCreacionAdminTenantGlobal4(syncQs);
                const syncResumen = leerProp(syncPayload, 'sincronizacionResumen') || {};
                const cambiosSincronizacion: CambioSincronizacionHerencia[] = comoLista(leerProp(syncPayload, 'sincronizacion'))
                    .flatMap((contexto) => comoLista(leerProp(contexto, 'cambios')).map((cambio) => ({
                    ...comoObjeto(cambio),
                    fuenteHerencia: leerProp(contexto, 'fuenteHerencia') || '-',
                    tenantSuperTenant: leerProp(contexto, 'tenantSuperTenant') || null,
                })));
                const contextosSincronizados = Number(leerProp(syncResumen, 'contextosSincronizados') || 0);
                const rutasSincronizadas = Number(leerProp(syncResumen, 'rutasSincronizadasAproximadas') || 0);
                toastTransaccionDesdePayload(leerProp(syncPayload, 'transaccionResumen') as TransaccionResumen | undefined);
                invalidarReglasCache();
                const rulesMap = await loadRuleCatalogParaAlcance(endpointId);
                const saSeleccionado = isTenantSuperAdminScopeOption(tgSel)
                    ? tgSel.slice(TENANT_SUPERADMIN_SCOPE_PREFIX.length).trim()
                    : resolveTenantSuperAdminIdForHerenciaSelect(tgSel, tenantGlobales, String(tenantGlobalActor?.tenantSuperAdminId || '').trim());
                const rolSaSeleccionado = resolveRolSaReglasGlobales(saSeleccionado).replace(/_/g, ' ').trim();
                const reglasUnicasAlcance = Array.from(new Map(Object.values(rulesMap).map((rule) => [resolveReglaLegacyId(rule) || resolveReglaPublicId(rule), rule])).values()) as ReglaGobernanza[];
                const reglasDelSa = saSeleccionado
                    ? findReglasPorTenantSuperAdmin(rulesMap, saSeleccionado)
                    : reglasUnicasAlcance;
                const reglaTenantSeleccionada = (reglasDelSa.length ? reglasDelSa : reglasUnicasAlcance).find((rule) => rolSaSeleccionado === 'DIOS' ? rule?.securityPlatform === true : rule?.securityPlatform !== true) || (reglasDelSa.length ? reglasDelSa[0] : reglasUnicasAlcance[0]);
                const buildPermisoKey = (item: unknown): string => {
                    const id = normalizePermisoRefId(item);
                    const path = String(leerProp(item, 'path') || '').trim().toLowerCase();
                    return id || path;
                };
                const vistasRegla = comoLista(reglaTenantSeleccionada?.recurso);
                const accionesRegla = comoLista(reglaTenantSeleccionada?.accionesUsu);
                const vistasHerencia = comoLista(herenciaSeleccionadaAntes?.vistas);
                const accionesHerencia = comoLista(herenciaSeleccionadaAntes?.acciones);
                const vistasReglaKeys = new Set(vistasRegla.map(buildPermisoKey).filter(Boolean));
                const vistasHerenciaKeys = new Set(vistasHerencia.map(buildPermisoKey).filter(Boolean));
                const accionesReglaKeys = new Set(accionesRegla.map(buildPermisoKey).filter(Boolean));
                const accionesHerenciaKeys = new Set(accionesHerencia.map(buildPermisoKey).filter(Boolean));
                const diffReglaHerencia: CambioSincronizacionHerencia[] = [
                    ...vistasRegla.filter((item) => !vistasHerenciaKeys.has(buildPermisoKey(item))).map((item) => ({
                        rutaId: buildPermisoKey(item),
                        nombre: String(leerProp(item, 'name') || leerProp(item, 'label') || leerProp(item, 'path') || buildPermisoKey(item)),
                        path: String(leerProp(item, 'path') || ''),
                        tipo: String(leerProp(item, 'tipo') || leerProp(item, 'type') || 'VISTA'),
                        antes: { asociada: false },
                        despues: { asociada: false },
                        resultado: 'DISPONIBLE_PARA_PARAMETRIZAR',
                    })),
                    ...vistasHerencia.filter((item) => !vistasReglaKeys.has(buildPermisoKey(item))).map((item) => ({
                        rutaId: buildPermisoKey(item),
                        nombre: String(leerProp(item, 'name') || leerProp(item, 'label') || leerProp(item, 'path') || buildPermisoKey(item)),
                        path: String(leerProp(item, 'path') || ''),
                        tipo: String(leerProp(item, 'tipo') || leerProp(item, 'type') || 'VISTA'),
                        antes: { asociada: true },
                        despues: { asociada: true },
                        resultado: 'HERENCIA_NO_INCLUIDA_EN_REGLA',
                    })),
                    ...accionesRegla.filter((item) => !accionesHerenciaKeys.has(buildPermisoKey(item))).map((item) => ({
                        rutaId: buildPermisoKey(item),
                        nombre: String(leerProp(item, 'etiquetas') || leerProp(item, 'method') || buildPermisoKey(item)),
                        path: '',
                        tipo: 'ACCIÓN',
                        antes: { asociada: false },
                        despues: { asociada: false },
                        resultado: 'DISPONIBLE_PARA_PARAMETRIZAR',
                    })),
                    ...accionesHerencia.filter((item) => !accionesReglaKeys.has(buildPermisoKey(item))).map((item) => ({
                        rutaId: buildPermisoKey(item),
                        nombre: String(leerProp(item, 'etiquetas') || leerProp(item, 'method') || buildPermisoKey(item)),
                        path: '',
                        tipo: 'ACCIÓN',
                        antes: { asociada: true },
                        despues: { asociada: true },
                        resultado: 'HERENCIA_NO_INCLUIDA_EN_REGLA',
                    })),
                ];
                const digestDespues = computeRuleCatalogPermisosDigest(rulesMap);
                const countDespues = Object.keys(rulesMap).length;
                const catalogoCambio = digestAntes !== digestDespues;
                setRuleCatalog(rulesMap);
                if (countDespues > 0) {
                    toast.success(`Catálogo de reglas cargado: ${countDespues} documento(s).`);
                }
                else {
                    toast.warning('No se encontraron reglas para el SuperAdmin/tenant elegido.');
                }
                const herenciaAplicada = await fetchHerenciasAsociadasByTenantGlobal(endpointId, tgSel, rulesMap, { notify: true });
                const reglaCatalogoSeleccionada = herenciaSeleccionadaId.startsWith(REGLA_SA_SYNTH_PREFIX)
                    ? Object.values(rulesMap).find((rule) => {
                        const rid = resolveReglaLegacyId(rule) || resolveReglaPublicId(rule);
                        return `${REGLA_SA_SYNTH_PREFIX}${rid}` === herenciaSeleccionadaId;
                    })
                    : reglaTenantSeleccionada || null;
                const vistasDespues = reglaCatalogoSeleccionada
                    ? comoLista(reglaCatalogoSeleccionada?.recurso).length
                    : vistasAntes + cambiosSincronizacion.filter((cambio) => cambio?.antes?.asociada !== true && cambio?.despues?.asociada === true).length;
                const accionesDespues = reglaCatalogoSeleccionada
                    ? comoLista(reglaCatalogoSeleccionada?.accionesUsu).length
                    : accionesAntes;
                const cambiosComparacion = reglaTenantSeleccionada ? diffReglaHerencia : cambiosSincronizacion;
                const nuevasParametrizables: NuevaParametrizableSync[] = cambiosComparacion.filter((cambio) => cambio?.resultado === 'DISPONIBLE_PARA_PARAMETRIZAR' ||
                    (cambio?.antes?.asociada !== true && cambio?.resultado !== 'HERENCIA_NO_INCLUIDA_EN_REGLA'));
                const lineas: string[] = [
                    `Documentos en catálogo de reglas: ${countAntes} → ${countDespues}.`,
                    reglaTenantSeleccionada
                        ? `Comparación directa: regla del tenant seleccionado (${vistasRegla.length} vistas / ${accionesRegla.length} acciones) contra su herencia existente (${vistasHerencia.length} vistas / ${accionesHerencia.length} acciones).`
                        : 'No se encontró una regla propia del tenant seleccionado para comparar con su herencia.',
                    countDespues === 0
                        ? 'No se encontraron reglas para el SuperAdmin/tenant elegido. Verifica generacionTenatGlobales en Mongo y el dominio activo.'
                        : '',
                    `Sincronización del servidor: ${contextosSincronizados} contexto(s), ${rutasSincronizadas} vista(s) agregada(s) a la herencia.`,
                    catalogoCambio
                        ? 'Hay cambios en el catálogo (reglas nuevas o permisos/recursos actualizados).'
                        : 'La firma del catálogo coincide con la anterior (mismo contenido efectivo de permisos).',
                    herenciaAplicada
                        ? `Herencia aplicada al formulario (id): ${herenciaAplicada}`
                        : 'No quedó herencia seleccionada (sin opciones o sin datos).',
                    'Las listas Vistas / Acciones reflejan la herencia devuelta por el servidor.',
                ].filter(Boolean);
                setReglasHerenciaSyncReport({
                    lineas,
                    cambios: cambiosComparacion,
                    reglaSeleccionada: {
                        id: herenciaSeleccionadaId,
                        nombre: reglaTenantSeleccionada
                            ? `Regla ${resolveReglaLegacyId(reglaTenantSeleccionada) || resolveReglaPublicId(reglaTenantSeleccionada)} ↔ ${String(herenciaSeleccionadaOption?.label || herenciaSeleccionadaId)}`
                            : String(herenciaSeleccionadaOption?.label || herenciaSeleccionadaId),
                        fuente: reglaTenantSeleccionada
                            ? `regla propia de ${rolSaSeleccionado || 'tenant'} contra ${String(herenciaSeleccionadaAntes?.fuenteHerencia || 'herencia parametrizada')}`
                            : String(herenciaSeleccionadaAntes?.fuenteHerencia || 'herencia parametrizada'),
                        vistasAntes,
                        accionesAntes,
                        vistasDespues,
                        accionesDespues,
                    },
                    nuevasParametrizables,
                });
                if (herenciaAplicada) {
                    toast.success('Vistas y acciones del formulario actualizadas desde herencia/regla.');
                }
            }
            catch (e: unknown) {
                if (!toastErrorConTransaccion(e)) {
                    toast.error(String((e as Error | undefined)?.message || 'No se pudo sincronizar catálogo y herencia'));
                }
            }
            finally {
                setReglasHerenciaSyncBusy(false);
            }
        };
        return ejecutar(...args);
    });
    const sincronizarJerarquiaReglasGlobalesCrear = conGuardiaRedireccion((...args: Parameters<(() => Promise<void>)>) => {
        const { saJerarquiaPosicion, setCrearReglasJerarquiaSyncing, setDiffPadreData, setDiffPoliticasSel, setDiffVistasSel, setShowDiffPadreModal, hydrateData, resolveActiveReglasEndpointId, getFieldValue, loadDeltaForRule } = getContext();
        const ejecutar = async () => {
            if (saJerarquiaPosicion.esHijo) {
                setCrearReglasJerarquiaSyncing(true);
                try {
                    const res: unknown = await getTenantTipoSincronizarJerarquiaDiffPadre2();
                    setDiffPadreData((leerProp(res, 'data') ?? null) as DiffPadreData | null);
                    setDiffPoliticasSel(new Set());
                    setDiffVistasSel(new Set());
                    setShowDiffPadreModal(true);
                }
                catch (err: unknown) {
                    toast.error(String((err as Error | undefined)?.message || 'No se pudo obtener el diff del SA padre'));
                }
                finally {
                    setCrearReglasJerarquiaSyncing(false);
                }
                return;
            }
            setCrearReglasJerarquiaSyncing(true);
            try {
                const res: unknown = await postTenantTipoSincronizarJerarquiaCountersGlobales();
                const ins = Number(leerProp(res, 'data', 'insertadosEnCountersGlobal') ?? 0);
                const rev = Number(leerProp(res, 'data', 'filasCounterRevisadas') ?? 0);
                const vistas = Number(leerProp(res, 'data', 'vistasSincronizadas') ?? 0);
                toast.success(String(leerProp(res, 'msg') || '') ||
                    `Jerarquía sincronizada: ${ins} materialización(es) en counters global (${rev} revisadas), ${vistas} vista(s) nueva(s) en regla.`);
                await hydrateData({ force: true });
                const epActualizar = resolveActiveReglasEndpointId();
                if (epActualizar === 'tenant-actualizar-global-reglas') {
                    const ruleId = getFieldValue(epActualizar, 'x-regla-id').trim();
                    if (ruleId) {
                        await loadDeltaForRule(epActualizar, ruleId);
                    }
                }
            }
            catch (err: unknown) {
                toast.error(String((err as Error | undefined)?.message || 'No se pudo sincronizar la jerarquía'));
            }
            finally {
                setCrearReglasJerarquiaSyncing(false);
            }
        };
        return ejecutar(...args);
    });
    const aplicarDiffPoliticasPadre = conGuardiaRedireccion((...args: Parameters<(() => Promise<void>)>) => {
        const { diffPadreData, diffPoliticasSel, diffVistasSel, setAplicandoDiffPadre, setShowDiffPadreModal, setDiffPadreData, setDiffVistasSel, hydrateData } = getContext();
        const ejecutar = async () => {
            if (!diffPadreData || (!diffPoliticasSel.size && !diffVistasSel.size))
                return;
            setAplicandoDiffPadre(true);
            try {
                const res: unknown = await postTenantTipoSincronizarJerarquiaAplicarDiffPadre(diffPoliticasSel, diffVistasSel);
                toast.success(String(leerProp(res, 'msg') || '') ||
                    `${diffPoliticasSel.size} política(s) y ${diffVistasSel.size} vista(s) aplicada(s) del SA padre`);
                setShowDiffPadreModal(false);
                setDiffPadreData(null);
                setDiffVistasSel(new Set());
                await hydrateData({ force: true });
            }
            catch (err: unknown) {
                toast.error(String((err as Error | undefined)?.message || 'No se pudo aplicar las políticas del padre'));
            }
            finally {
                setAplicandoDiffPadre(false);
            }
        };
        return ejecutar(...args);
    });
    return { sincronizarCatalogoReglasYHerencia, sincronizarJerarquiaReglasGlobalesCrear, aplicarDiffPoliticasPadre };
}

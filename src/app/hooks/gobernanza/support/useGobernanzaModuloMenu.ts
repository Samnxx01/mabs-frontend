import type { GobernanzaModuloConfig } from '@/app/config/gobernanza/support/gobernanzaModuloConfig';
import { GOBERNANZA_MODULO_ACTION_QUERY_DEFAULT, gobernanzaModuloOperativoStub } from '@/app/config/gobernanza/support/gobernanzaModuloConfig';
import { getGobernanzaModuloCatalogoLocal, normalizeGobernanzaModuloSlug } from '@/app/config/gobernanza/support/gobernanzaModulosCatalog';
import { GOBERNANZA_GENERIC_ACTION_IDS, normalizarGobernanzaMenuAcciones, normalizarGobernanzaMenuPath, resolverGobernanzaEndpointId, } from '@/app/services/gobernanza/support/gobernanzaActionIds';
import { ENDPOINTS_BY_ID } from '@/app/services/gobernanza/support/gobernanzaEndpointCatalog';
import { filtrarConfigsConAlcancesParametrizados } from '@/app/services/gobernanza/support/gobernanzaModuloAlcance';
import { accionMenuToEndpointSpec, accionToEndpointSpecMinimo, buildAccionesFromConfigsClient, buildAccionesHubDesdeConfigsClient, endpointSpecCatalogoSinFieldsSiComponente, endpointSpecParaFormulario, enriquecerAccionesDesdeConfigs, esAccionMenuFormulario, resolverConfigActivaPorMenuPath, } from '@/app/services/gobernanza/support/gobernanzaModuloMenuMappers';
import { buildGobernanzaAccionesGridFromEndpoints, buildGobernanzaMenuTabsFromEndpoints, } from '@/app/services/gobernanza/support/gobernanzaModuloMenuUi';
import { fetchGobernanzaModuloConfigs, fetchGobernanzaModuloOperativo } from '@/app/services/gobernanza/support/gobernanzaModuloService';
import { canonicalGobernanzaTipoSection } from '@/app/services/gobernanza/support/gobernanzaModuloTipoDefaults';
import { resolverSeleccionAccionGobernanza } from '@/app/services/gobernanza/support/gobernanzaSeleccionAccion';
import type { GobernanzaModuloConfigApi, GobernanzaModuloMenuAccion } from '@/app/types/gobernanza/support/gobernanzaModuloApiTypes';
import type { EndpointSpec } from '@/app/types/gobernanza/support/parametrosGobernanzaTypes';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useAjustarAlCambiar } from '@/app/hooks/useAjustarAlCambiar';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
type ResultadoMenuOperativo = Awaited<ReturnType<typeof fetchGobernanzaModuloOperativo>>;
function apiModuloToConfig(api: GobernanzaModuloConfigApi): GobernanzaModuloConfig {
    return {
        slug: api.slug,
        section: api.section,
        label: api.nombre ?? api.label,
        description: api.description,
        endpointIds: api.endpointIds ?? [],
        defaultActionId: api.defaultActionId || '',
        actionQueryParam: api.actionQueryParam || GOBERNANZA_MODULO_ACTION_QUERY_DEFAULT,
        submenuTitle: api.submenuTitle,
        submenuHint: api.submenuHint,
        basePath: api.frontPath,
        formularioComponent: api.formularioComponent ?? null,
        formularioId: api.formularioId ?? null,
        rutaId: api.rutaId ?? null,
        menuPath: api.menuPath ?? null,
    };
}
function fallbackConfigFromSlug(slug: string): GobernanzaModuloConfig | null {
    const local = getGobernanzaModuloCatalogoLocal(slug);
    if (local) {
        return gobernanzaModuloOperativoStub(local.slug, {
            section: local.section,
            label: local.label,
            description: local.description,
        });
    }
    return gobernanzaModuloOperativoStub(slug);
}
export type UseGobernanzaModuloMenuOptions = {
    moduloSlug: string | null | undefined;
    /** Sección en BD (permisos | tenant | corporativo). Prioridad sobre moduloSlug en el GET. */
    sectionKey?: string | null;
    /** Ruta SPA actual: resuelve gobernanzaModuloConfigs por menuPath. */
    menuPath?: string | null;
    syncDefaultAction?: boolean;
    /**
     * Pestañas + formulario en la misma página (hub PermisosGlobal): sin ?accion= ni navegar a subrutas.
     */
    inlineFormularios?: boolean;
    /** Hub operaciones: fuerza menú desde gobernanzaModuloConfigs (excluye ruta contenedora). */
    operacionesHub?: boolean;
    /** Filtra por gobernanzaModuloTipos.section (p. ej. gobernanza). */
    tipoSection?: string | null;
    /** Si false, no llama al API (p. ej. cuando ParametrosGobernanza no está en flujo inline). */
    enabled?: boolean;
    /** Acción del catálogo al abrir subruta (p. ej. perm-admin-tenant-global). */
    preferredActionId?: string | null;
    /** Restringe el menú dinámico a endpoints operativos autorizados por la pantalla contenedora. */
    allowedEndpointIds?: string[];
};
export function useGobernanzaModuloMenu({ moduloSlug, sectionKey = null, menuPath = null, syncDefaultAction = true, inlineFormularios = false, operacionesHub = false, tipoSection = null, enabled = true, preferredActionId = null, allowedEndpointIds, }: UseGobernanzaModuloMenuOptions) {
    const navigate = useNavigate();
    const { pathname } = useLocation();
    const [searchParams, setSearchParams] = useSearchParams();
    const slug = moduloSlug ? normalizeGobernanzaModuloSlug(String(moduloSlug)) : '';
    const sectionQuery = String(sectionKey || slug || 'permisos').trim().toLowerCase();
    const menuPathNorm = normalizarGobernanzaMenuPath(menuPath);
    const preferredActionNorm = String(preferredActionId || '').trim();
    const tipoSectionNorm = canonicalGobernanzaTipoSection(tipoSection);
    const allowedEndpointKey = (allowedEndpointIds ?? []).map((id) => String(id).trim()).filter(Boolean).sort().join('|');
    const [menuLoading, setMenuLoading] = useState(Boolean(enabled && sectionQuery));
    const [menuError, setMenuError] = useState<string | null>(null);
    const [menuAcciones, setMenuAcciones] = useState<GobernanzaModuloMenuAccion[] | null>(null);
    const [menuConfigApi, setMenuConfigApi] = useState<GobernanzaModuloConfigApi | null>(null);
    const [menuConfigs, setMenuConfigs] = useState<GobernanzaModuloConfigApi[]>([]);
    const [menuDefaultActionId, setMenuDefaultActionId] = useState<string | null>(null);
    const [saJerarquiaConCorporativo, setSaJerarquiaConCorporativo] = useState(false);
    const [menuConfigCount, setMenuConfigCount] = useState(0);
    const [selectedActionId, setSelectedActionId] = useState('');
    /** Consulta el menú operativo y resuelve acciones y configs; no toca estado (los `setState` van en `aplicarMenu`). */
    const obtenerMenu = useCallback(async () => {
        const res = await fetchGobernanzaModuloOperativo({
            section: sectionQuery,
            menuPath: menuPathNorm || undefined,
            hubOperaciones: operacionesHub,
            tipoSection: tipoSectionNorm || undefined,
        });
        let acciones = Array.isArray(res.acciones) ? res.acciones : [];
        let configs = filtrarConfigsConAlcancesParametrizados(Array.isArray(res.configs) ? res.configs : []);
        if (operacionesHub) {
            const completos = Array.isArray(res.configsCompletos) ? res.configsCompletos : [];
            if (completos.length) {
                configs = filtrarConfigsConAlcancesParametrizados(completos);
            }
            else {
                try {
                    const raw = await fetchGobernanzaModuloConfigs(sectionQuery, {
                        tipoSection: tipoSectionNorm || undefined,
                    });
                    const full = Array.isArray(raw.configs) ? raw.configs : [];
                    if (full.length)
                        configs = filtrarConfigsConAlcancesParametrizados(full);
                }
                catch {
                    // usa configs del GET operativo
                }
            }
            const hubAcciones = buildAccionesHubDesdeConfigsClient(configs, menuPathNorm || undefined);
            if (hubAcciones.length) {
                acciones = hubAcciones;
            }
        }
        else if (!acciones.length && configs.length) {
            acciones = buildAccionesFromConfigsClient(configs);
        }
        acciones = enriquecerAccionesDesdeConfigs(acciones, configs, menuPathNorm || undefined);
        acciones = normalizarGobernanzaMenuAcciones(acciones);
        acciones = acciones.filter((a) => a.disponible !== false);
        if (allowedEndpointKey) {
            const permitidos = new Set(allowedEndpointKey.split('|'));
            acciones = acciones.filter((a) => permitidos.has(resolverGobernanzaEndpointId({
                endpointId: a.endpointId,
                id: a.id,
                formularioComponent: a.formularioComponent,
                menuPath: a.menuPath,
            })));
        }
        if (!acciones.length && !configs.length) {
            const raw = await fetchGobernanzaModuloConfigs(sectionQuery, {
                tipoSection: tipoSectionNorm || undefined,
            });
            configs = filtrarConfigsConAlcancesParametrizados(Array.isArray(raw.configs) ? raw.configs : []);
            if (configs.length) {
                const baseAcciones = operacionesHub
                    ? buildAccionesHubDesdeConfigsClient(configs, menuPathNorm || undefined)
                    : buildAccionesFromConfigsClient(configs);
                acciones = enriquecerAccionesDesdeConfigs(baseAcciones, configs, menuPathNorm || undefined);
                acciones = normalizarGobernanzaMenuAcciones(acciones);
                acciones = acciones.filter((a) => a.disponible !== false);
                if (allowedEndpointKey) {
                    const permitidos = new Set(allowedEndpointKey.split('|'));
                    acciones = acciones.filter((a) => permitidos.has(resolverGobernanzaEndpointId({
                        endpointId: a.endpointId,
                        id: a.id,
                        formularioComponent: a.formularioComponent,
                        menuPath: a.menuPath,
                    })));
                }
            }
        }
        return { res, configs, acciones };
    }, [sectionQuery, menuPathNorm, operacionesHub, tipoSectionNorm, allowedEndpointKey]);
    /** Vuelca en el estado el resultado de `obtenerMenu`. */
    const aplicarMenu = useCallback(({ res, configs, acciones }: { res: ResultadoMenuOperativo; configs: GobernanzaModuloConfigApi[]; acciones: GobernanzaModuloMenuAccion[] }) => {
        setMenuConfigs(configs);
        setMenuConfigCount(configs.length || res.meta?.configCount || 0);
        setMenuAcciones(acciones);
        const cfgActiva = resolverConfigActivaPorMenuPath(configs, menuPathNorm || res.modulo?.menuPath);
        const firstCfg = cfgActiva ?? configs[0];
        setMenuConfigApi(res.modulo
            ? { ...res.modulo, label: res.modulo.nombre ?? res.modulo.label }
            : (firstCfg
                ? {
                    slug: firstCfg.slug,
                    section: firstCfg.section,
                    nombre: firstCfg.nombre ?? firstCfg.label,
                    label: firstCfg.nombre ?? firstCfg.label,
                    description: firstCfg.description,
                    frontPath: firstCfg.frontPath || '',
                    menuPath: firstCfg.menuPath ?? null,
                    rutaId: firstCfg.rutaId ?? null,
                    formularioId: firstCfg.formularioId ?? null,
                    formularioNombre: firstCfg.formularioNombre ?? null,
                    formularioComponent: firstCfg.formularioComponent ?? null,
                    defaultActionId: firstCfg.defaultActionId ?? acciones[0]?.id ?? null,
                    actionQueryParam: firstCfg.actionQueryParam || 'accion',
                    submenuTitle: firstCfg.submenuTitle,
                    submenuHint: firstCfg.submenuHint,
                    endpointIds: acciones.map((a) => a.id),
                }
                : null));
        setMenuDefaultActionId(res.defaultActionId
            ?? res.modulo?.defaultActionId
            ?? acciones.find((a) => a.disponible)?.id
            ?? acciones[0]?.id
            ?? null);
        setSaJerarquiaConCorporativo(Boolean(res.saJerarquiaConCorporativo));
    }, [menuPathNorm]);
    /** Número de la última carga: al cambiar de ruta, una respuesta anterior que llegue tarde no pisa el menú. */
    const secuenciaMenu = useRef(0);
    /** Carga el menú; los `setState` ocurren solo al resolver la petición (los reinicios van en `refreshMenu` / el ajuste de render). */
    const cargarMenu = useCallback((): Promise<void> => {
        const secuencia = ++secuenciaMenu.current;
        if (!enabled || !sectionQuery)
            return Promise.resolve();
        const vigente = () => secuencia === secuenciaMenu.current;
        return obtenerMenu()
            .then((resultado) => {
                if (vigente())
                    aplicarMenu(resultado);
            })
            .catch((err: unknown) => {
                if (!vigente())
                    return;
                setMenuAcciones(null);
                setMenuConfigApi(null);
                setMenuConfigs([]);
                setMenuConfigCount(0);
                setMenuError(err instanceof Error ? err.message : 'Error al cargar configuración');
            })
            .finally(() => {
                if (vigente())
                    setMenuLoading(false);
            });
    }, [enabled, sectionQuery, obtenerMenu, aplicarMenu]);
    /** Reinicio al deshabilitar / indicador de carga al habilitar. */
    const reiniciarMenu = useCallback(() => {
        if (!enabled || !sectionQuery) {
            setMenuLoading(false);
            setMenuAcciones(null);
            setMenuConfigApi(null);
            setMenuConfigs([]);
            setMenuConfigCount(0);
            return;
        }
        setMenuLoading(true);
        setMenuError(null);
    }, [enabled, sectionQuery]);
    /** Recarga manual: reinicia el estado y vuelve a pedir el menú. */
    const refreshMenu = useCallback(async () => {
        reiniciarMenu();
        await cargarMenu();
    }, [reiniciarMenu, cargarMenu]);
    // Mismas entradas que `cargarMenu`: al cambiar alguna se reinicia durante el render (sin setState síncrono en el efecto).
    // En el montaje no hace falta: `menuLoading` ya nace en `enabled && sectionQuery` y el resto del estado nace vacío.
    useAjustarAlCambiar([enabled, sectionQuery, menuPathNorm, operacionesHub, tipoSectionNorm, allowedEndpointKey], reiniciarMenu);
    useEffect(() => {
        void cargarMenu();
    }, [cargarMenu]);
    const config = useMemo((): GobernanzaModuloConfig => {
        if (menuConfigApi)
            return apiModuloToConfig(menuConfigApi);
        return fallbackConfigFromSlug(slug) ?? {
            slug,
            section: 'tenant',
            label: slug,
            description: '',
            endpointIds: [],
            defaultActionId: '',
        };
    }, [menuConfigApi, slug]);
    const actionQueryParam = config.actionQueryParam ?? GOBERNANZA_MODULO_ACTION_QUERY_DEFAULT;
    const pathnameNorm = normalizarGobernanzaMenuPath(pathname);
    /** Quita ?accion=accion-api (u otros ids genéricos) de la URL. */
    useEffect(() => {
        const q = searchParams.get(actionQueryParam)?.trim();
        if (!q || !GOBERNANZA_GENERIC_ACTION_IDS.has(q))
            return;
        setSearchParams((prev) => {
            const next = new URLSearchParams(prev);
            next.delete(actionQueryParam);
            return next;
        }, { replace: true });
    }, [searchParams, actionQueryParam, setSearchParams]);
    const configLabelBd = useMemo(() => String(menuConfigApi?.nombre || menuConfigApi?.label || config.label || '').trim(), [menuConfigApi, config.label]);
    const actionShortLabels = useMemo(() => {
        if (!menuAcciones?.length)
            return undefined;
        const map: Record<string, string> = {};
        for (const a of menuAcciones) {
            const label = String(a.shortLabel || a.title || configLabelBd).trim();
            if (label)
                map[a.id] = label;
            const catalogId = resolverGobernanzaEndpointId({
                endpointId: a.endpointId,
                id: a.id,
                formularioComponent: a.formularioComponent,
                menuPath: a.menuPath,
            });
            if (catalogId && catalogId !== a.id && label)
                map[catalogId] = label;
        }
        return map;
    }, [menuAcciones, configLabelBd]);
    const menuDisponibleById = useMemo(() => {
        if (!menuAcciones?.length)
            return undefined;
        return Object.fromEntries(menuAcciones.map((a) => [a.id, a.disponible]));
    }, [menuAcciones]);
    /** Menú operativo: exclusivamente acciones de gobernanzaModuloConfigs (API). */
    const endpoints = useMemo((): EndpointSpec[] => {
        if (menuAcciones === null)
            return [];
        const section = config.section;
        const mapped = menuAcciones.map((item) => accionMenuToEndpointSpec(item, section));
        const result = mapped.filter((e): e is EndpointSpec => Boolean(e));
        if (menuAcciones.length && !result.length) {
            return menuAcciones.map((item) => accionToEndpointSpecMinimo(item, section));
        }
        return result;
    }, [menuAcciones, config.section]);
    const usaMenuPorRuta = useMemo(() => (menuAcciones ?? []).some((a) => esAccionMenuFormulario(a)), [menuAcciones]);
    const activeActionIdResolved = useMemo(() => {
        const endpointFromComponent = resolverGobernanzaEndpointId({
            formularioComponent: menuConfigApi?.formularioComponent ?? config.formularioComponent,
        });
        return resolverSeleccionAccionGobernanza({
            acciones: menuAcciones ?? [],
            endpointIds: endpoints.map((endpoint) => endpoint.id),
            queryActionId: searchParams.get(actionQueryParam),
            preferredActionId: preferredActionNorm,
            menuPath: menuPathNorm,
            defaultActionIds: [endpointFromComponent, menuDefaultActionId, config.defaultActionId, menuConfigApi?.defaultActionId],
        });
    }, [
        menuPathNorm,
        menuAcciones,
        config.formularioComponent,
        config.defaultActionId,
        menuConfigApi,
        searchParams,
        actionQueryParam,
        preferredActionNorm,
        menuDefaultActionId,
        endpoints,
    ]);
    // Ajuste de la acción seleccionada durante el render (antes era un efecto): fuera de modo inline se limpia y, dentro,
    // si la selección no es válida se siembra con la preferida / resuelta / primera. Cada `setState` solo ocurre mientras
    // la condición se cumple y la deja de cumplir en el render siguiente, así que no hay bucle.
    if (!inlineFormularios) {
        if (selectedActionId !== '')
            setSelectedActionId('');
    }
    else if (endpoints.length) {
        const valid = (id: string) => id && endpoints.some((e) => e.id === id);
        if (!valid(selectedActionId)) {
            const seed = (preferredActionNorm && valid(preferredActionNorm) ? preferredActionNorm : '')
                || (activeActionIdResolved && valid(activeActionIdResolved) ? activeActionIdResolved : '')
                || endpoints[0]?.id
                || '';
            if (seed)
                setSelectedActionId(seed);
        }
    }
    const activeActionId = inlineFormularios && selectedActionId
        ? selectedActionId
        : activeActionIdResolved;
    const activeAccionMenu = useMemo(() => {
        if (!menuAcciones?.length)
            return null;
        if (!activeActionId)
            return menuAcciones[0] ?? null;
        return (menuAcciones.find((a) => a.id === activeActionId) ??
            menuAcciones.find((a) => a.endpointId === activeActionId) ??
            menuAcciones.find((a) => resolverGobernanzaEndpointId({
                endpointId: a.endpointId,
                id: a.id,
                formularioComponent: a.formularioComponent,
            }) === activeActionId) ??
            null);
    }, [menuAcciones, activeActionId]);
    const activeEndpoint = useMemo(() => {
        const componentHint = activeAccionMenu?.formularioComponent
            ?? menuConfigApi?.formularioComponent
            ?? config.formularioComponent
            ?? null;
        const catalogFromAccion = resolverGobernanzaEndpointId({
            endpointId: activeAccionMenu?.endpointId,
            formularioComponent: componentHint,
            menuPath: activeAccionMenu?.menuPath,
        });
        if (catalogFromAccion && ENDPOINTS_BY_ID[catalogFromAccion]) {
            const base = ENDPOINTS_BY_ID[catalogFromAccion];
            return endpointSpecCatalogoSinFieldsSiComponente({
                ...base,
                title: String(activeAccionMenu?.shortLabel || activeAccionMenu?.title || base.title).trim(),
                description: String(activeAccionMenu?.description || base.description).trim(),
            }, componentHint);
        }
        if (activeActionId && ENDPOINTS_BY_ID[activeActionId]) {
            return endpointSpecCatalogoSinFieldsSiComponente(ENDPOINTS_BY_ID[activeActionId], componentHint);
        }
        const formSpec = endpointSpecParaFormulario(activeAccionMenu, config.section, componentHint);
        if (formSpec)
            return formSpec;
        const found = endpoints.find((e) => e.id === activeActionId);
        if (activeAccionMenu)
            return accionToEndpointSpecMinimo(activeAccionMenu, config.section);
        const fromComponent = resolverGobernanzaEndpointId({ formularioComponent: componentHint });
        if (fromComponent && ENDPOINTS_BY_ID[fromComponent]) {
            return endpointSpecCatalogoSinFieldsSiComponente(ENDPOINTS_BY_ID[fromComponent], componentHint);
        }
        return found ?? null;
    }, [
        activeAccionMenu,
        config.section,
        config.formularioComponent,
        menuConfigApi?.formularioComponent,
        endpoints,
        activeActionId,
    ]);
    const menuTabs = useMemo(() => buildGobernanzaMenuTabsFromEndpoints(endpoints, {
        shortLabels: actionShortLabels,
        disponibleById: menuDisponibleById,
        configLabel: configLabelBd,
    }), [endpoints, actionShortLabels, menuDisponibleById, configLabelBd]);
    const accionesGrid = useMemo(() => buildGobernanzaAccionesGridFromEndpoints(endpoints, {
        shortLabels: actionShortLabels,
        disponibleById: menuDisponibleById,
        configLabel: configLabelBd,
    }), [endpoints, actionShortLabels, menuDisponibleById, configLabelBd]);
    useEffect(() => {
        if (!syncDefaultAction || menuLoading || !activeActionId)
            return;
        if (usaMenuPorRuta && !inlineFormularios)
            return;
        if (GOBERNANZA_GENERIC_ACTION_IDS.has(activeActionId))
            return;
        const current = searchParams.get(actionQueryParam)?.trim();
        if (current && endpoints.some((e) => e.id === current))
            return;
        if (!ENDPOINTS_BY_ID[activeActionId] && !endpoints.some((e) => e.id === activeActionId))
            return;
        setSearchParams((prev) => {
            const next = new URLSearchParams(prev);
            next.set(actionQueryParam, activeActionId);
            return next;
        }, { replace: true });
    }, [
        syncDefaultAction,
        menuLoading,
        activeActionId,
        searchParams,
        actionQueryParam,
        endpoints,
        usaMenuPorRuta,
        inlineFormularios,
        setSearchParams,
    ]);
    const setActiveActionId = (id: string) => {
        if (inlineFormularios) {
            setSelectedActionId(id);
            return;
        }
        const accion = menuAcciones?.find((a) => a.id === id)
            ?? menuAcciones?.find((a) => normalizarGobernanzaMenuPath(a.menuPath) === normalizarGobernanzaMenuPath(id));
        const destino = String(accion?.menuPath || '').trim();
        if (destino && !inlineFormularios) {
            const destKey = normalizarGobernanzaMenuPath(destino).toLowerCase();
            if (destKey && destKey !== pathnameNorm.toLowerCase()) {
                const next = new URLSearchParams();
                next.set(actionQueryParam, id);
                navigate(`${destino}?${next.toString()}`);
                return;
            }
        }
        if (!id || GOBERNANZA_GENERIC_ACTION_IDS.has(id))
            return;
        if (!ENDPOINTS_BY_ID[id] && !endpoints.some((e) => e.id === id))
            return;
        setSearchParams((prev) => {
            const next = new URLSearchParams(prev);
            next.set(actionQueryParam, id);
            return next;
        }, { replace: true });
    };
    return {
        slug,
        config,
        menuConfigApi,
        menuConfigs,
        menuAcciones,
        menuLoading,
        menuError,
        menuDesdeApi: menuAcciones !== null,
        menuConfigCount,
        menuTabs,
        accionesGrid,
        endpoints,
        activeActionId,
        activeEndpoint,
        activeAccionMenu,
        setActiveActionId,
        actionShortLabels,
        menuDisponibleById,
        saJerarquiaConCorporativo,
        refreshMenu,
    };
}

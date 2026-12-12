import { useCallback } from 'react';
import { toast } from 'react-toastify';
import { GOBERNANZA_MODULO_POLITICA_BYPASS, GOBERNANZA_MODULO_POLITICAS_RUNTIME } from '@/app/config/gobernanza/support/gobernanzaModuloConfig';
import type { useParametrosGobernanza } from '@/app/hooks/useParametrosGobernanza';
import { governanceEndpointActionId, TENANT_GOVERNANCE_ACTION_IDS } from '@/app/presentation/actions';
import { estadisticasGobernanza, etiquetaEjecutarInline, sinClave, textosPaginaGobernanza } from '@/app/services/gobernanza/parametrosGobernanzaVistaUtil';
import { buildDiosReglaSaAccesoHelpRows } from '@/app/services/gobernanza/support/diosReglaAyudaHelpers';
import { computeGobernanzaEndpointCapabilities } from '@/app/services/gobernanza/support/gobernanzaEndpointCapabilities';
import { validarGobernanzaModuloInline } from '@/app/services/gobernanza/support/gobernanzaModuloFormularioGuard';
import { tieneFormularioComponentResuelto } from '@/app/services/gobernanza/support/gobernanzaModuloMenuMappers';
import { ENDPOINTS } from '@/app/services/gobernanza/support/parametrosGobernanzaEndpoints';
import { esEndpointCreacionSaDocumento } from '@/app/services/gobernanza/support/tenantSuperAdminInsertEndpoints';
import { reconectarSocket } from '@/app/socket/socketService';
import { DEFAULT_GOBERNANZA_CARD_DESIGN } from '@/app/types/gobernanza/support/gobernanzaCardDesignTypes';
import type { EndpointSpec } from '@/app/types/gobernanza/support/parametrosGobernanzaTypes';

const ENDPOINT_PROPIO = 'tenant-global-actualizar-propio';
const ENDPOINT_ACTUALIZAR_REGLAS_GLOBALES = 'tenant-actualizar-global-reglas';

/** Decisiones y acciones de la pantalla de Parámetros de Gobernanza; la vista solo pinta lo que aquí se calcula. */
export function useParametrosGobernanzaVista(estado: ReturnType<typeof useParametrosGobernanza>) {
    const {
        buildDiosReglaSaMetasMap, jerarquiaSaCounters, tenantGlobalActor, tenantSuperAdminsJerarquiaCounters,
        saJerarquiaTieneCorporativoEnCountersEfectivo, scopeJwtSaAlcanceJerarquiaValidado, resolveAccionMenuDesdeEndpointTab,
        resolveEndpointInlineDesdeMenu, useModuloInlineFlow, inlineModuloResolved, inlineModuloMenu, effectiveOperacionesHub,
        diosReglasDisponibleModal, modoSoloLecturaReglasDios, actualizarReglasGlobalesSoloLectura, diosReglaDiosExecuteDisabledReason,
        running, actorEsTenantSuperAdmin, inlineModuloValidacion, crearReglasJerarquiaSyncing, DIOS_REGLAS_ENDPOINT_IDS,
        diosReglaDiosExecuteButtonClassName, puedeMostrarToolbarSincronizarDios, runEndpoint, saJerarquiaPosicion,
        gobernanzaCapabilityContext, cardDesignById, endpointModal, setEndpointModal, setSaFilterByEndpoint,
        setTenantFilterByEndpoint, setDeltaByEndpoint, syncRouteWithEndpoint, lastOpenedRouteEndpointRef, onRouteEndpointClear,
        realtimeConnected, enableCardDesignEditor, designRouteEndpoint, inlineModuloEndpointIds, isRulesMode, vistas, acciones,
        tenantGlobales, contextos, availableEndpoints, esModuloPoliticaBypass, esModuloPoliticasRuntime, esModuloPoliticaEspecial,
    } = estado;

    /** Datos de la ayuda de acceso de la regla DIOS; nulo en los formularios que no la llevan. */
    const obtenerAyudaReglaDios = useCallback((endpointId: string) => {
        if (endpointId !== 'tenant-crear-dios-reglas' && endpointId !== 'tenant-actualizar-dios-reglas') {
            return null;
        }
        const metas = Array.from(buildDiosReglaSaMetasMap().values());
        const rows = buildDiosReglaSaAccesoHelpRows(metas, jerarquiaSaCounters, String(tenantGlobalActor?.tenantSuperAdminId || '').trim());
        return { rows, jwtScopeFullValidado: scopeJwtSaAlcanceJerarquiaValidado, jwtSaTieneCorporativo: saJerarquiaTieneCorporativoEnCountersEfectivo };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- buildDiosReglaSaMetasMap lee su contexto diferido (cambia de identidad en cada render); sus entradas reales son las dependencias de la lista
    }, [
        tenantSuperAdminsJerarquiaCounters,
        jerarquiaSaCounters,
        tenantGlobalActor?.tenantSuperAdminId,
        saJerarquiaTieneCorporativoEnCountersEfectivo,
        scopeJwtSaAlcanceJerarquiaValidado,
    ]);

    const capacidadesDe = (endpoint: EndpointSpec) => computeGobernanzaEndpointCapabilities(endpoint, gobernanzaCapabilityContext);

    /** Resuelve todo lo que necesita el formulario de un endpoint: validación, textos, bloqueos y herramientas. */
    const describirFormulario = (endpoint: EndpointSpec) => {
        const accionTab = resolveAccionMenuDesdeEndpointTab(endpoint);
        const endpointOperativo = resolveEndpointInlineDesdeMenu(endpoint);
        const validacionTab = useModuloInlineFlow && inlineModuloResolved
            ? validarGobernanzaModuloInline({
                config: {
                    ...inlineModuloMenu.config,
                    formularioComponent: accionTab?.formularioComponent ?? inlineModuloMenu.config.formularioComponent,
                    menuPath: accionTab?.menuPath ?? inlineModuloMenu.config.menuPath,
                    rutaId: accionTab?.rutaId ?? inlineModuloMenu.config.rutaId,
                },
                activeEndpoint: endpointOperativo,
                menuEndpointIds: inlineModuloMenu.endpoints.map((e) => e.id),
                menuDesdeApi: inlineModuloMenu.menuDesdeApi,
                menuLoading: inlineModuloMenu.menuLoading,
                paginaComponent: 'ParametrosGobernanza',
                accionMenu: accionTab,
                operacionesHub: effectiveOperacionesHub,
            })
            : null;
        const endpointSyncDios = ENDPOINTS.find((e) => e.id === 'tenant-actualizar-dios-reglas');
        const disponibleModal = diosReglasDisponibleModal(endpointOperativo);
        const ejecutarSoloLecturaDios = modoSoloLecturaReglasDios(endpointOperativo);
        const ejecutarSoloLecturaActualizarGlobales = endpointOperativo.id === ENDPOINT_ACTUALIZAR_REGLAS_GLOBALES && actualizarReglasGlobalesSoloLectura();
        const ejecutarDeshabilitado = ejecutarSoloLecturaDios || ejecutarSoloLecturaActualizarGlobales;
        const ejecutarDeshabilitadoRazon = ejecutarSoloLecturaDios
            ? diosReglaDiosExecuteDisabledReason
            : ejecutarSoloLecturaActualizarGlobales
                ? 'Jerarquía con corporativo en tenantJerarquiaCounter: solo consulta en tu rama, sin PUT desde este flujo.'
                : undefined;
        const runningSync = !!running['tenant-actualizar-dios-reglas'];
        const runningMain = !!running[endpointOperativo.id];
        const esModalReglasGlobalesCrearOActualizar = endpointOperativo.id === 'tenant-crear-global-reglas' || endpointOperativo.id === ENDPOINT_ACTUALIZAR_REGLAS_GLOBALES;
        /** Visible con JWT tenantSuperAdmin (crear POST y actualizar PUT). El API puede exigir corporativo en counters. */
        const mostrarSincJerarquiaReglasGlobales = esModalReglasGlobalesCrearOActualizar && actorEsTenantSuperAdmin();
        const esModuloInlineParametrizado = useModuloInlineFlow && Boolean(validacionTab ?? inlineModuloValidacion);
        const formularioComponentResuelto = accionTab?.formularioComponent
            ?? validacionTab?.formularioComponent
            ?? inlineModuloMenu.config.formularioComponent
            ?? null;
        const omitGenericFields = tieneFormularioComponentResuelto({ formularioComponent: formularioComponentResuelto })
            && endpointOperativo.fields.length === 0;
        const esPropio = endpointOperativo.id === ENDPOINT_PROPIO;
        return {
            endpointOperativo,
            validacionTab,
            validacionInline: esModuloInlineParametrizado ? validacionTab ?? inlineModuloValidacion : null,
            formularioComponentResuelto,
            omitGenericFields,
            endpointSyncDios: puedeMostrarToolbarSincronizarDios(endpointOperativo) ? endpointSyncDios : undefined,
            runningSync,
            mostrarSincJerarquiaReglasGlobales,
            esPropio,
            disposicion: {
                path: endpointOperativo.path,
                showApiPath: !useModuloInlineFlow && !esPropio,
                executeLabel: esPropio
                    ? 'Guardar cambios'
                    : useModuloInlineFlow
                        ? etiquetaEjecutarInline(endpointOperativo)
                        : 'Ejecutar',
                executeActionId: esEndpointCreacionSaDocumento(endpointOperativo.id) ? TENANT_GOVERNANCE_ACTION_IDS.CREATE_TENANT_USER : governanceEndpointActionId(endpointOperativo.id),
                actorLabel: endpointOperativo.actor,
                running: runningMain ||
                    (endpointOperativo.id === 'tenant-crear-dios-reglas' && runningSync) ||
                    (esModalReglasGlobalesCrearOActualizar && crearReglasJerarquiaSyncing),
                disponible: disponibleModal,
                executeDisabled: ejecutarDeshabilitado,
                executeDisabledReason: ejecutarDeshabilitadoRazon,
                executeButtonClassName: DIOS_REGLAS_ENDPOINT_IDS.has(endpointOperativo.id) ? diosReglaDiosExecuteButtonClassName : undefined,
            },
        };
    };

    const sincronizarReglaDios = (endpointSync: EndpointSpec, formularioOrigenId: string) => void runEndpoint(endpointSync, {
        diosSyncCompleta: true,
        diosFormSourceId: formularioOrigenId,
    });

    const tituloSincronizarJerarquia = saJerarquiaPosicion.esRaizPrimera
        ? 'SA raíz primaria: sincroniza counters global y reglas con lo parametrizado'
        : saJerarquiaPosicion.esHijo
            ? `SA hijo (padre: ${saJerarquiaPosicion.codigoPadre}): muestra lo que le falta parametrizar respecto a la regla del SA padre`
            : 'No disponible: el tenant no ocupa posición de raíz primaria ni de hijo en tenantJerarquiaCounter';

    /** Diseño de tarjeta de un endpoint junto con sus permisos de edición. */
    const disenoDe = (endpoint: EndpointSpec) => {
        const capabilities = capacidadesDe(endpoint);
        return {
            capabilities,
            readOnly: !capabilities.canEditCardDesign,
            design: { ...DEFAULT_GOBERNANZA_CARD_DESIGN, ...cardDesignById[endpoint.id] },
        };
    };

    /** Ejecuta de inmediato los endpoints sin campos; los demás abren su formulario. */
    const ejecutarDesdeTarjeta = (endpoint: EndpointSpec) =>
        endpoint.fields.length === 0 ? runEndpoint(endpoint) : setEndpointModal(endpoint);

    /** Cierra el diálogo del endpoint y descarta los filtros temporales de la actualización de reglas. */
    const cerrarModalEndpoint = () => {
        if (endpointModal?.id === ENDPOINT_ACTUALIZAR_REGLAS_GLOBALES) {
            setSaFilterByEndpoint((prev) => sinClave(prev, ENDPOINT_ACTUALIZAR_REGLAS_GLOBALES));
            setTenantFilterByEndpoint((prev) => sinClave(prev, ENDPOINT_ACTUALIZAR_REGLAS_GLOBALES));
            setDeltaByEndpoint((prev) => sinClave(prev, ENDPOINT_ACTUALIZAR_REGLAS_GLOBALES));
        }
        setEndpointModal(null);
        if (syncRouteWithEndpoint) {
            lastOpenedRouteEndpointRef.current = undefined;
            onRouteEndpointClear?.();
        }
    };

    const avisarEstadoTiempoReal = () => {
        if (!realtimeConnected)
            reconectarSocket();
        toast.info(realtimeConnected
            ? 'Visualización de reglas y herencias en tiempo real activa.'
            : 'Conexión en tiempo real inactiva. Intentando reconectar...');
    };

    const encabezadoModulo = {
        title: esModuloPoliticasRuntime
            ? GOBERNANZA_MODULO_POLITICAS_RUNTIME.label
            : esModuloPoliticaBypass
                ? GOBERNANZA_MODULO_POLITICA_BYPASS.label
                : inlineModuloMenu.panelTitle,
        description: esModuloPoliticasRuntime
            ? GOBERNANZA_MODULO_POLITICAS_RUNTIME.description
            : esModuloPoliticaBypass
                ? GOBERNANZA_MODULO_POLITICA_BYPASS.description
                : inlineModuloMenu.panelHint,
        submenuTitle: effectiveOperacionesHub || esModuloPoliticaEspecial ? undefined : inlineModuloMenu.submenuTitle,
        hideInfoBanner: effectiveOperacionesHub || esModuloPoliticaEspecial,
        menuLoading: esModuloPoliticaEspecial ? false : inlineModuloMenu.menuLoading,
    };

    return {
        ...textosPaginaGobernanza(isRulesMode),
        stats: estadisticasGobernanza({
            vistas: vistas.length,
            acciones: acciones.length,
            tenants: tenantGlobales.length,
            contextos: contextos.length,
            reglas: isRulesMode ? availableEndpoints.length : null,
        }),
        encabezadoModulo,
        modalEndpointAbierto: !!endpointModal &&
            !(useModuloInlineFlow && endpointModal && inlineModuloEndpointIds.has(endpointModal.id)),
        dialogoDisenoAbierto: Boolean(enableCardDesignEditor && designRouteEndpoint),
        obtenerAyudaReglaDios,
        capacidadesDe,
        describirFormulario,
        sincronizarReglaDios,
        tituloSincronizarJerarquia,
        disenoDe,
        ejecutarDesdeTarjeta,
        cerrarModalEndpoint,
        avisarEstadoTiempoReal,
    };
}

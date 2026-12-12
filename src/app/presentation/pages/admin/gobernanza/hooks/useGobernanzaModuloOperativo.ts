import { useCallback, useMemo } from 'react';
import {
    aplicarAlcanceAAcciones,
    configDeAccion,
    mensajeSinAcciones,
} from '@/app/services/gobernanza/moduloOperativoVista';
import type { GobernanzaEndpointCapabilities } from '@/app/services/gobernanza/support/gobernanzaEndpointCapabilities';
import { validarGobernanzaModuloInline } from '@/app/services/gobernanza/support/gobernanzaModuloFormularioGuard';
import { buildGobernanzaMenuTabsFromEndpoints } from '@/app/services/gobernanza/support/gobernanzaModuloMenuUi';
import type { EndpointSpec } from '@/app/types/gobernanza/support/parametrosGobernanzaTypes';
import type { ParametrosGobernanzaModuloMenuState } from '../useParametrosGobernanzaModuloMenu';

/** Pestañas, validaciones y avisos del flujo operativo de un módulo de gobernanza. */
export function useGobernanzaModuloOperativo({
    menuState,
    getCapabilities,
    paginaComponent,
    hideParametrizarMenu,
}: {
    menuState: NonNullable<ParametrosGobernanzaModuloMenuState>;
    getCapabilities: (endpoint: EndpointSpec) => GobernanzaEndpointCapabilities;
    paginaComponent: string;
    hideParametrizarMenu: boolean;
}) {
    const {
        config,
        menuLoading,
        menuError,
        menuDesdeApi,
        menuAcciones,
        menuConfigCount,
        endpoints,
        accionesGrid,
        activeEndpoint,
        activeAccionMenu,
        actionShortLabels,
        menuDisponibleById,
    } = menuState;

    const scopeDisponibleById = useMemo(
        () => Object.fromEntries(endpoints.map((ep) => [ep.id, getCapabilities(ep).scopeDisponible])),
        [endpoints, getCapabilities]
    );

    const menuTabs = useMemo(
        () =>
            buildGobernanzaMenuTabsFromEndpoints(endpoints, {
                shortLabels: actionShortLabels,
                disponibleById: menuDisponibleById,
                scopeDisponibleById,
                configLabel: String(config.label || '').trim() || undefined,
            }),
        [endpoints, actionShortLabels, menuDisponibleById, scopeDisponibleById, config.label]
    );

    const accionesGridConScope = useMemo(
        () => aplicarAlcanceAAcciones(accionesGrid, scopeDisponibleById),
        [accionesGrid, scopeDisponibleById]
    );

    /** Valida un formulario del menú con la parametrización de su acción. */
    const validarAccion = useCallback((accion: typeof activeAccionMenu, endpoint: typeof activeEndpoint) =>
        validarGobernanzaModuloInline({
            config: configDeAccion(config, accion),
            activeEndpoint: endpoint,
            menuEndpointIds: endpoints.map((e) => e.id),
            menuDesdeApi,
            menuLoading,
            paginaComponent,
            accionMenu: accion,
            operacionesHub: hideParametrizarMenu,
        }),
    [config, endpoints, menuDesdeApi, menuLoading, paginaComponent, hideParametrizarMenu]);

    const validacion = useMemo(
        () => validarAccion(activeAccionMenu, activeEndpoint),
        [validarAccion, activeAccionMenu, activeEndpoint]
    );

    const sinAcciones = !menuLoading && !endpoints.length && !(menuAcciones?.length);

    return {
        moduloSlug: String(config.slug || '').trim(),
        menuPathInicial: activeAccionMenu?.menuPath ?? config.menuPath ?? null,
        menuTabs,
        accionesGridConScope,
        validacion,
        validarAccion,
        mensajeSinAcciones: sinAcciones
            ? mensajeSinAcciones({
                menuError,
                menuDesdeApi,
                menuConfigCount,
                sinMenuAcciones: menuAcciones?.length === 0 || menuAcciones === null,
                section: config.section,
                label: config.label,
            })
            : null,
    };
}

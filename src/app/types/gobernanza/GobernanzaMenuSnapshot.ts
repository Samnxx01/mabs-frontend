/** Contrato de lectura del menu; compartido por dominio y presentacion sin importar hooks. */
import type { GobernanzaModuloConfig } from '@/app/config/gobernanza/support/gobernanzaModuloConfig';
import type { GobernanzaAccionGridItem, GobernanzaMenuTabItem } from '@/app/services/gobernanza/support/gobernanzaModuloMenuUi';
import type { ParametrosGobernanzaModuloMenuParametrizacion } from '@/app/services/gobernanza/support/parametrosGobernanzaModuloMenu';
import type { GobernanzaModuloConfigApi, GobernanzaModuloMenuAccion } from '@/app/types/gobernanza/support/gobernanzaModuloApiTypes';
import type { EndpointSpec } from '@/app/types/gobernanza/support/parametrosGobernanzaTypes';
export type GobernanzaMenuSnapshot = {
    parametrizacion: ParametrosGobernanzaModuloMenuParametrizacion | null;
    config: GobernanzaModuloConfig;
    panelTitle: string;
    panelHint: string;
    submenuTitle: string;
    submenuHint: string;
    slug: string;
    menuConfigApi: GobernanzaModuloConfigApi | null;
    menuConfigs: GobernanzaModuloConfigApi[];
    menuAcciones: GobernanzaModuloMenuAccion[] | null;
    menuLoading: boolean;
    menuError: string | null;
    menuDesdeApi: boolean;
    menuConfigCount: number;
    menuTabs: GobernanzaMenuTabItem[];
    accionesGrid: GobernanzaAccionGridItem[];
    endpoints: EndpointSpec[];
    activeActionId: string;
    activeEndpoint: EndpointSpec | null;
    activeAccionMenu: GobernanzaModuloMenuAccion | null;
    setActiveActionId: (id: string) => void;
    actionShortLabels: Record<string, string> | undefined;
    menuDisponibleById: {
        [k: string]: boolean;
    } | undefined;
    saJerarquiaConCorporativo: boolean;
    refreshMenu: () => Promise<void>;
};

import { type GenericSelectOption } from "@/app/services/gobernanza/support/parametrosGobernanzaPureHelpers";
import { useState } from "react";

export function useGobernanzaHerenciasEstado() {

    const [herenciasUsuario, setHerenciasUsuario] = useState<any[]>([]);

    const [herenciasExistentesPorTG, setHerenciasExistentesPorTG] = useState<Record<string, any[]>>({});

    const [herenciasPorUsuario, setHerenciasPorUsuario] = useState<Record<string, any[]>>({});

    const [loadingHerenciasPorUsuario, setLoadingHerenciasPorUsuario] = useState<Record<string, boolean>>({});

    const [herenciaAsociadaOptionsByEndpoint, setHerenciaAsociadaOptionsByEndpoint] = useState<Record<string, GenericSelectOption[]>>({});

    const [herenciaAsociadaDataByEndpoint, setHerenciaAsociadaDataByEndpoint] = useState<Record<string, Record<string, any>>>({});

    const [vistasDesactivarSeleccion, setVistasDesactivarSeleccion] = useState<Record<string, string[]>>({});

    const [syncInfoByEndpoint, setSyncInfoByEndpoint] = useState<Record<string, any>>({});

    const [syncRunningByEndpoint, setSyncRunningByEndpoint] = useState<Record<string, boolean>>({});

    const [herenciaDetalle, setHerenciaDetalle] = useState<any | null>(null);

    const [reglasHerenciaSyncReport, setReglasHerenciaSyncReport] = useState<{
        lineas: string[];
        cambios: any[];
        reglaSeleccionada?: {
            id: string;
            nombre: string;
            fuente: string;
            vistasAntes: number;
            accionesAntes: number;
            vistasDespues: number;
            accionesDespues: number;
        };
        nuevasParametrizables?: any[];
    } | null>(null);

    const [reglasHerenciaSyncBusy, setReglasHerenciaSyncBusy] = useState(false);

    const [crearReglasJerarquiaSyncing, setCrearReglasJerarquiaSyncing] = useState(false);
  return { herenciasUsuario, setHerenciasUsuario, herenciasExistentesPorTG, setHerenciasExistentesPorTG, herenciasPorUsuario, setHerenciasPorUsuario, loadingHerenciasPorUsuario, setLoadingHerenciasPorUsuario, herenciaAsociadaOptionsByEndpoint, setHerenciaAsociadaOptionsByEndpoint, herenciaAsociadaDataByEndpoint, setHerenciaAsociadaDataByEndpoint, vistasDesactivarSeleccion, setVistasDesactivarSeleccion, syncInfoByEndpoint, setSyncInfoByEndpoint, syncRunningByEndpoint, setSyncRunningByEndpoint, herenciaDetalle, setHerenciaDetalle, reglasHerenciaSyncReport, setReglasHerenciaSyncReport, reglasHerenciaSyncBusy, setReglasHerenciaSyncBusy, crearReglasJerarquiaSyncing, setCrearReglasJerarquiaSyncing };
}

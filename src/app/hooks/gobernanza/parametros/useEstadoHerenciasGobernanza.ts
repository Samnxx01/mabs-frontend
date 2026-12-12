import { type GenericSelectOption } from "@/app/services/gobernanza/support/parametrosGobernanzaPureHelpers";
import { useState } from "react";

/** Herencias, diferencias con el padre, usuarios destino y filtros por endpoint. */
export function useEstadoHerenciasGobernanza() {
    const [diffPadreData, setDiffPadreData] = useState<{
        faltanEnHijo: {
            id: string;
            codigo: string | null;
            dominio: string | null;
            tipo: string | null;
            efecto: string | null;
            activo: boolean;
        }[];
        totalFaltantes: number;
        codigoPadre: string;
        faltanVistas: {
            id: string;
            name: string | null;
            path: string | null;
        }[];
        totalVistasHijoLeFaltan: number;
    } | null>(null);
    const [showDiffPadreModal, setShowDiffPadreModal] = useState(false);
    const [diffPoliticasSel, setDiffPoliticasSel] = useState<Set<string>>(new Set());
    const [diffVistasSel, setDiffVistasSel] = useState<Set<string>>(new Set());
    const [aplicandoDiffPadre, setAplicandoDiffPadre] = useState(false);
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
    const [usuariosDestinoSel, setUsuariosDestinoSel] = useState<Record<string, string[]>>({});
    const [usuariosDisponibles, setUsuariosDisponibles] = useState<Record<string, {
        id: string;
        label: string;
    }[]>>({});
    const [loadingUsuarios, setLoadingUsuarios] = useState<Record<string, boolean>>({});
    const [deltaByEndpoint, setDeltaByEndpoint] = useState<Record<string, any>>({});
    const [loadingDeltaByEndpoint, setLoadingDeltaByEndpoint] = useState<Record<string, boolean>>({});
    const [tenantFilterByEndpoint, setTenantFilterByEndpoint] = useState<Record<string, string>>({});
    const [saFilterByEndpoint, setSaFilterByEndpoint] = useState<Record<string, string>>({});
    return {
        diffPadreData, setDiffPadreData, showDiffPadreModal, setShowDiffPadreModal, diffPoliticasSel,
        setDiffPoliticasSel, diffVistasSel, setDiffVistasSel, aplicandoDiffPadre, setAplicandoDiffPadre,
        herenciasUsuario, setHerenciasUsuario, herenciasExistentesPorTG, setHerenciasExistentesPorTG,
        herenciasPorUsuario, setHerenciasPorUsuario, loadingHerenciasPorUsuario,
        setLoadingHerenciasPorUsuario, herenciaAsociadaOptionsByEndpoint,
        setHerenciaAsociadaOptionsByEndpoint, herenciaAsociadaDataByEndpoint,
        setHerenciaAsociadaDataByEndpoint, vistasDesactivarSeleccion, setVistasDesactivarSeleccion,
        syncInfoByEndpoint, setSyncInfoByEndpoint, syncRunningByEndpoint, setSyncRunningByEndpoint,
        herenciaDetalle, setHerenciaDetalle, reglasHerenciaSyncReport, setReglasHerenciaSyncReport,
        reglasHerenciaSyncBusy, setReglasHerenciaSyncBusy, crearReglasJerarquiaSyncing,
        setCrearReglasJerarquiaSyncing, usuariosDestinoSel, setUsuariosDestinoSel, usuariosDisponibles,
        setUsuariosDisponibles, loadingUsuarios, setLoadingUsuarios, deltaByEndpoint, setDeltaByEndpoint,
        loadingDeltaByEndpoint, setLoadingDeltaByEndpoint, tenantFilterByEndpoint, setTenantFilterByEndpoint,
        saFilterByEndpoint, setSaFilterByEndpoint,
    };
}

import { type GenericSelectOption } from "@/app/services/gobernanza/support/parametrosGobernanzaPureHelpers";
import type { DeltaReglaGobernanza, DiffPadreData, HerenciaDetalleUsuario, HerenciaGobernanza, HerenciasAsociadasPorId, InfoSincronizacionHerencia, InformeSincronizacionHerencia } from "@/app/services/gobernanza/support/gobernanzaTiposCompartidos";
import { useState } from "react";

/** Herencias, diferencias con el padre, usuarios destino y filtros por endpoint. */
export function useEstadoHerenciasGobernanza() {
    const [diffPadreData, setDiffPadreData] = useState<DiffPadreData | null>(null);
    const [showDiffPadreModal, setShowDiffPadreModal] = useState(false);
    const [diffPoliticasSel, setDiffPoliticasSel] = useState<Set<string>>(new Set());
    const [diffVistasSel, setDiffVistasSel] = useState<Set<string>>(new Set());
    const [aplicandoDiffPadre, setAplicandoDiffPadre] = useState(false);
    const [herenciasUsuario, setHerenciasUsuario] = useState<HerenciaGobernanza[]>([]);
    const [herenciasExistentesPorTG, setHerenciasExistentesPorTG] = useState<Record<string, HerenciaGobernanza[]>>({});
    const [herenciasPorUsuario, setHerenciasPorUsuario] = useState<Record<string, HerenciaGobernanza[]>>({});
    const [loadingHerenciasPorUsuario, setLoadingHerenciasPorUsuario] = useState<Record<string, boolean>>({});
    const [herenciaAsociadaOptionsByEndpoint, setHerenciaAsociadaOptionsByEndpoint] = useState<Record<string, GenericSelectOption[]>>({});
    const [herenciaAsociadaDataByEndpoint, setHerenciaAsociadaDataByEndpoint] = useState<Record<string, HerenciasAsociadasPorId>>({});
    const [vistasDesactivarSeleccion, setVistasDesactivarSeleccion] = useState<Record<string, string[]>>({});
    const [syncInfoByEndpoint, setSyncInfoByEndpoint] = useState<Record<string, InfoSincronizacionHerencia>>({});
    const [syncRunningByEndpoint, setSyncRunningByEndpoint] = useState<Record<string, boolean>>({});
    const [herenciaDetalle, setHerenciaDetalle] = useState<HerenciaDetalleUsuario | null>(null);
    const [reglasHerenciaSyncReport, setReglasHerenciaSyncReport] = useState<InformeSincronizacionHerencia | null>(null);
    const [reglasHerenciaSyncBusy, setReglasHerenciaSyncBusy] = useState(false);
    const [crearReglasJerarquiaSyncing, setCrearReglasJerarquiaSyncing] = useState(false);
    const [usuariosDestinoSel, setUsuariosDestinoSel] = useState<Record<string, string[]>>({});
    const [usuariosDisponibles, setUsuariosDisponibles] = useState<Record<string, {
        id: string;
        label: string;
    }[]>>({});
    const [loadingUsuarios, setLoadingUsuarios] = useState<Record<string, boolean>>({});
    const [deltaByEndpoint, setDeltaByEndpoint] = useState<Record<string, DeltaReglaGobernanza>>({});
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

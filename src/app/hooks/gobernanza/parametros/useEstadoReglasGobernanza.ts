import { crearContextoDiferido } from "@/app/utils/contextoDiferido";
import { useGobernanzaCatalogoRefEffect } from "@/app/hooks/gobernanza/useGobernanzaCargaEffects";
import { computeRuleCatalogPermisosDigest, type Accion, type CatalogSelection, type ContextOption, type HeredaGlobalOption, type HeredaScope, type ReglaOption, type Vista } from "@/app/services/gobernanza/support/parametrosGobernanzaPureHelpers";
import { buildDominioPorSaMapFromSaMetas } from "@/app/services/gobernanza/support/parametrosGobernanzaRuleCatalog";
import type { CatalogoReglas } from "@/app/services/gobernanza/support/gobernanzaTiposCompartidos";
import { type PoliticaRuntime } from "@/app/services/politicasRuntimeService";
import { useMemo, useRef, useState } from "react";
import type { useEstadoTenantsGobernanza } from './useEstadoTenantsGobernanza';

type Opciones = Pick<ReturnType<typeof useEstadoTenantsGobernanza>, 'tenantSuperAdminsJerarquiaCounters'>;

/** Vistas, acciones, reglas, contextos y selecciones de las reglas. */
export function useEstadoReglasGobernanza(opciones: Opciones) {
    const {
        tenantSuperAdminsJerarquiaCounters,
    } = opciones;
    const [vistas, setVistas] = useState<Vista[]>([]);
    const [acciones, setAcciones] = useState<Accion[]>([]);
    const [reglas, setReglas] = useState<ReglaOption[]>([]);
    const [contextos, setContextos] = useState<ContextOption[]>([]);
    const [ruleCatalog, setRuleCatalog] = useState<CatalogoReglas>({});
    const ruleCatalogRef = useRef<CatalogoReglas>({});
    useGobernanzaCatalogoRefEffect(crearContextoDiferido({ ruleCatalogRef: () => ruleCatalogRef, ruleCatalog: () => ruleCatalog }), [ruleCatalog]);
    const [, setDominioPlataformaSistema] = useState('');
    const dominioPorSaMap = useMemo(() => buildDominioPorSaMapFromSaMetas(tenantSuperAdminsJerarquiaCounters), [tenantSuperAdminsJerarquiaCounters]);
    const ruleCatalogPermisosDigest = useMemo(() => computeRuleCatalogPermisosDigest(ruleCatalog), [ruleCatalog]);
    const [heredaGlobalOptions, setHeredaGlobalOptions] = useState<HeredaGlobalOption[]>([]);
    const [heredaGlobalScopeById, setHeredaGlobalScopeById] = useState<Record<string, HeredaScope>>({});
    const [catalogSelection, setCatalogSelection] = useState<Record<string, CatalogSelection>>({});
    const [diosReglaAccionesSeleccion, setDiosReglaAccionesSeleccion] = useState<Record<string, string[]>>({});
    const reglaDiosAplicadaRef = useRef('');
    const reglaUsuarioAplicadaRef = useRef('');
    const [diosReglaRecursosSeleccion, setDiosReglaRecursosSeleccion] = useState<Record<string, string[]>>({});
    const [diosReglaTenantsSel, setDiosReglaTenantsSel] = useState<Record<string, string[]>>({});
    const [diosReglaUsuariosPorTenantSel, setDiosReglaUsuariosPorTenantSel] = useState<Record<string, Record<string, string[]>>>({});
    const [politicasRuntimeCatalog, setPoliticasRuntimeCatalog] = useState<PoliticaRuntime[]>([]);
    const [reglasPoliticasRuntimeSel, setReglasPoliticasRuntimeSel] = useState<Record<string, string[]>>({});
    const [bulkAllMode, setBulkAllMode] = useState<Record<string, boolean>>({});
    return {
        vistas, setVistas, acciones, setAcciones, reglas, setReglas, contextos, setContextos, ruleCatalog,
        setRuleCatalog, ruleCatalogRef, setDominioPlataformaSistema, dominioPorSaMap,
        ruleCatalogPermisosDigest, heredaGlobalOptions, setHeredaGlobalOptions, heredaGlobalScopeById,
        setHeredaGlobalScopeById, catalogSelection, setCatalogSelection, diosReglaAccionesSeleccion,
        setDiosReglaAccionesSeleccion, reglaDiosAplicadaRef, reglaUsuarioAplicadaRef,
        diosReglaRecursosSeleccion, setDiosReglaRecursosSeleccion, diosReglaTenantsSel,
        setDiosReglaTenantsSel, diosReglaUsuariosPorTenantSel, setDiosReglaUsuariosPorTenantSel,
        politicasRuntimeCatalog, setPoliticasRuntimeCatalog, reglasPoliticasRuntimeSel,
        setReglasPoliticasRuntimeSel, bulkAllMode, setBulkAllMode,
    };
}

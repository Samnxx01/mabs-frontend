import { type DiosRecursoRow, type DiosRecursoSuiteJerarquia } from "@/app/services/gobernanza/support/diosReglaRecursosJerarquia";
import { type HydrateBundle } from "@/app/services/gobernanza/support/parametrosGobernanzaHydrate";
import { type NodoRuta } from "@/app/services/gobernanza/support/parametrosGobernanzaPureHelpers";
import { type JerarquiaResponse } from "@/app/services/tenantUsuariosService";
import { useRef, useState } from "react";

/** Árbol de recursos DIOS y referencias que evitan cargas repetidas. */
export function useEstadoRecursosGobernanza() {
    const [rutasJerarquia, setRutasJerarquia] = useState<NodoRuta[]>([]);
    const [diosRecursosJerarquiaTree, setDiosRecursosJerarquiaTree] = useState<DiosRecursoSuiteJerarquia[]>([]);
    const [diosRecursosJerarquiaFlat, setDiosRecursosJerarquiaFlat] = useState<DiosRecursoRow[]>([]);
    const [diosRecursosJerarquiaLoading, setDiosRecursosJerarquiaLoading] = useState(false);
    const [diosRecursosByFormId, setDiosRecursosByFormId] = useState<Record<string, DiosRecursoRow>>({});
    const [suiteSelByEndpoint, setSuiteSelByEndpoint] = useState<Record<string, string>>({});
    const [expandedModulos, setExpandedModulos] = useState<Set<string>>(new Set());
    const jerarquiaUsuariosRef = useRef<JerarquiaResponse | null>(null);
    const hydrateLoadingPrevRef = useRef<boolean | null>(null);
    const hydrateSessionRef = useRef<{
        promise: Promise<void> | null;
        finishedAt: number;
    }>({
        promise: null,
        finishedAt: 0,
    });
    const HYDRATE_DEDUPE_MS = 45000;
    const diosJerarquiaLoadRef = useRef<{
        promise: Promise<void> | null;
        done: boolean;
    }>({
        promise: null,
        done: false,
    });
    const hydrateBundlesLoadedRef = useRef<Set<HydrateBundle>>(new Set());
    const hydrateDeferredRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    return {
        rutasJerarquia, setRutasJerarquia, diosRecursosJerarquiaTree, setDiosRecursosJerarquiaTree,
        diosRecursosJerarquiaFlat, setDiosRecursosJerarquiaFlat, diosRecursosJerarquiaLoading,
        setDiosRecursosJerarquiaLoading, diosRecursosByFormId, setDiosRecursosByFormId, suiteSelByEndpoint,
        setSuiteSelByEndpoint, expandedModulos, setExpandedModulos, jerarquiaUsuariosRef,
        hydrateLoadingPrevRef, hydrateSessionRef, HYDRATE_DEDUPE_MS, diosJerarquiaLoadRef,
        hydrateBundlesLoadedRef, hydrateDeferredRef,
    };
}

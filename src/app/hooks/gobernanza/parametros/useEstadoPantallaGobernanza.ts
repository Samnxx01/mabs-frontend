import { useRealtimeConnectionStatus } from "@/app/realtime/useRealtimeConnectionStatus";
import { type PermisoItem } from "@/app/services/gobernanza/support/parametrosGobernanzaPureHelpers";
import { loadAllCardDesigns, persistAllCardDesigns, type GobernanzaCardDesign } from "@/app/types/gobernanza/support/gobernanzaCardDesignTypes";
import type { EndpointSection, EndpointSpec } from "@/app/types/gobernanza/support/parametrosGobernanzaTypes";
import { useCallback, useLayoutEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import type { useVistaGobernanzaDerivada } from './useVistaGobernanzaDerivada';

type Opciones = Pick<ReturnType<typeof useVistaGobernanzaDerivada>, 'initialResolvedSection'>;

/** Sección activa, modal, diseño de tarjetas, búsquedas, ejecución y datos de formulario. */
export function useEstadoPantallaGobernanza(opciones: Opciones) {
    const {
        initialResolvedSection,
    } = opciones;
    const [activeSection, setActiveSection] = useState<EndpointSection>(initialResolvedSection);
    const [searchParams, setSearchParams] = useSearchParams();
    const [endpointModal, setEndpointModal] = useState<EndpointSpec | null>(null);
    const [cardDesignById, setCardDesignById] = useState<Record<string, GobernanzaCardDesign>>(() => typeof window !== 'undefined' ? loadAllCardDesigns() : {});
    const updateCardDesignForEndpoint = useCallback((endpointId: string, next: GobernanzaCardDesign) => {
        setCardDesignById((prev) => {
            const merged = { ...prev, [endpointId]: next };
            persistAllCardDesigns(merged);
            return merged;
        });
    }, []);
    const [endpointSearch, setEndpointSearch] = useState('');
    const [reglasSearch, setReglasSearch] = useState('');
    const [vistaSearchByEndpoint, setVistaSearchByEndpoint] = useState<Record<string, string>>({});
    const [reglasTenantFilter, setReglasTenantFilter] = useState('');
    const [loadingData, setLoadingData] = useState(false);
    const [realtimeSyncing, setRealtimeSyncing] = useState(false);
    const realtimeConnected = useRealtimeConnectionStatus();
    const [running, setRunning] = useState<Record<string, boolean>>({});
    const [result, setResult] = useState<Record<string, string>>({});
    const [resultData, setResultData] = useState<Record<string, unknown>>({});
    const [formData, setFormData] = useState<Record<string, Record<string, string>>>({});
    const formDataRef = useRef<Record<string, Record<string, string>>>({});
    // Última versión del formulario para handlers y efectos: se actualiza antes del siguiente paint y antes de cualquier efecto pasivo.
    useLayoutEffect(() => { formDataRef.current = formData; });
    const [permisoData, setPermisoData] = useState<Record<string, PermisoItem[]>>({});
    return {
        activeSection, setActiveSection, searchParams, setSearchParams, endpointModal, setEndpointModal,
        cardDesignById, updateCardDesignForEndpoint, endpointSearch, setEndpointSearch, reglasSearch,
        setReglasSearch, vistaSearchByEndpoint, setVistaSearchByEndpoint, reglasTenantFilter,
        setReglasTenantFilter, loadingData, setLoadingData, realtimeSyncing, setRealtimeSyncing,
        realtimeConnected, running, setRunning, result, setResult, resultData, setResultData, formData,
        setFormData, formDataRef, permisoData, setPermisoData,
    };
}

import { GOBERNANZA_PARAMETRIZACION_UI_SETS_VACIO, toParametrizacionUiSets, type GobernanzaParametrizacionUi, type GobernanzaParametrizacionUiSets, } from '@/app/config/gobernanza/support/gobernanzaParametrizacionUi';
import { fetchGobernanzaParametrizacionUi, peekGobernanzaParametrizacionUiCache } from '@/app/services/gobernanza/support/gobernanzaModuloService';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useAjustarAlCambiar } from '@/app/hooks/useAjustarAlCambiar';
export type UseGobernanzaParametrizacionUiOptions = {
    enabled?: boolean;
};
/**
 * Conjuntos de endpointId para ParametrosGobernanza, derivados de gobernanzaModuloConfigs.
 */
export function useGobernanzaParametrizacionUi(options: UseGobernanzaParametrizacionUiOptions = {}) {
    const enabled = options.enabled !== false;
    const [raw, setRaw] = useState<GobernanzaParametrizacionUi | null>(() => peekGobernanzaParametrizacionUiCache());
    const [loading, setLoading] = useState(enabled && !peekGobernanzaParametrizacionUiCache());
    const [error, setError] = useState<string | null>(null);
    /** Pide la parametrización (el servicio responde desde su caché sin ir a la red cuando ya la tiene). */
    const leer = useCallback((): Promise<void> => fetchGobernanzaParametrizacionUi()
        .then((data) => { setRaw(data); })
        .catch((err) => {
            setError(err instanceof Error ? err.message : 'No se pudo cargar parametrización UI');
            setRaw(null);
        })
        .finally(() => { setLoading(false); }), []);
    const refresh = useCallback(async () => {
        if (!enabled) {
            setLoading(false);
            setRaw(null);
            return;
        }
        const cached = peekGobernanzaParametrizacionUiCache();
        if (cached) {
            setRaw(cached);
            setLoading(false);
            setError(null);
            return;
        }
        setLoading(true);
        setError(null);
        await leer();
    }, [enabled, leer]);
    // Al montar y al activar/desactivar, el estado previo a la lectura se ajusta durante el render.
    useAjustarAlCambiar([enabled], () => {
        if (!enabled) {
            setLoading(false);
            setRaw(null);
            return;
        }
        const cached = peekGobernanzaParametrizacionUiCache();
        if (cached) setRaw(cached);
        setLoading(!cached);
        setError(null);
    }, { incluirMontaje: true });
    useEffect(() => {
        // Siempre se consulta: con caché no hay petición y así `loading` se apaga aunque la caché llegara entre render y efecto.
        if (enabled) void leer();
    }, [enabled, leer]);
    const sets: GobernanzaParametrizacionUiSets = useMemo(() => (raw ? toParametrizacionUiSets(raw) : GOBERNANZA_PARAMETRIZACION_UI_SETS_VACIO), [raw]);
    return {
        loading,
        error,
        raw,
        sets,
        refresh,
        ready: Boolean(raw) && !loading,
    };
}
export type GobernanzaParametrizacionUiState = ReturnType<typeof useGobernanzaParametrizacionUi>;

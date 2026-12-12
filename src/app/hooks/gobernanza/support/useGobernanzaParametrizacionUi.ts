import { GOBERNANZA_PARAMETRIZACION_UI_SETS_VACIO, toParametrizacionUiSets, type GobernanzaParametrizacionUi, type GobernanzaParametrizacionUiSets, } from '@/app/config/gobernanza/support/gobernanzaParametrizacionUi';
import { fetchGobernanzaParametrizacionUi, peekGobernanzaParametrizacionUiCache } from '@/app/services/gobernanza/support/gobernanzaModuloService';
import { useCallback, useEffect, useMemo, useState } from 'react';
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
        try {
            const data = await fetchGobernanzaParametrizacionUi();
            setRaw(data);
        }
        catch (err) {
            setError(err instanceof Error ? err.message : 'No se pudo cargar parametrización UI');
            setRaw(null);
        }
        finally {
            setLoading(false);
        }
    }, [enabled]);
    useEffect(() => {
        // eslint-disable-next-line react-hooks/set-state-in-effect -- refresh decide según la caché del servicio (peek) en el momento de ejecutarse: si se movieran los reinicios al render y la caché cambiara entre el render y el efecto, `loading` quedaría en true sin petición. Se conserva la lectura de caché dentro del efecto.
        void refresh();
    }, [refresh]);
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

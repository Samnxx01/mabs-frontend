import { useCallback, useEffect, useState } from 'react';
import { getHealthStatus, pingDianSoap, type DianPingData, type HealthResponse } from '@/app/services/healthService';
import { loadHealthCache, saveHealthCache } from '@/app/services/healthCache';
import { useEventoRealtime } from '@/app/realtime/useEventoRealtime';

// Valor de arranque: luego manda el tiempo de validación que parametriza el servidor.
const REFRESCO_INICIAL_S = 300;

/**
 * Estado, efectos y acciones de la pantalla Estado del sistema.
 * @returns Último diagnóstico (o el guardado en caché), indicadores de consulta y prueba SOAP de la DIAN.
 */
export function useEstadoSistema() {
    const [data, setData] = useState<HealthResponse | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
    const [refreshing, setRefreshing] = useState(false);
    const [pinging, setPinging] = useState(false);
    const [pingResult, setPingResult] = useState<DianPingData | null>(null);
    const [cachedAt, setCachedAt] = useState<string | null>(null);

    /** Pinta un diagnóstico recién consultado y lo deja en caché. */
    const aplicar = useCallback((result: HealthResponse) => {
        setData(result);
        setLastUpdated(new Date(result.timestamp));
        setCachedAt(null);
        saveHealthCache(result);
    }, []);

    const fetchStatus = useCallback(async (manual = false) => {
        if (manual) setRefreshing(true);
        else if (!data) setLoading(true);

        setError(null);
        try {
            aplicar(await getHealthStatus());
        } catch {
            const cached = loadHealthCache();
            if (cached) {
                setData(cached.data);
                setCachedAt(cached.savedAt);
                setError('backend-down');
            } else {
                setError('No se pudo conectar al servidor. Verifica tu conexión.');
            }
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, [data, aplicar]);

    const handleDianPing = useCallback(async () => {
        setPinging(true);
        setPingResult(null);
        try {
            const res = await pingDianSoap();
            setPingResult(res.data);
        } catch {
            setPingResult({ ok: false, latencyMs: 0, error: 'No se pudo conectar al backend.' });
        } finally {
            setPinging(false);
        }
    }, []);

    useEffect(() => {
        // eslint-disable-next-line react-hooks/set-state-in-effect -- carga asíncrona compartida con acciones y tiempo real: marca la carga al iniciar y escribe el resultado al resolver; el efecto solo dispara la petición (reescribirlo cambiaría cuándo se pide)
        fetchStatus();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- consulta inicial única; fetchStatus cambia con `data` y relanzaría la petición tras cada respuesta
    }, []);

    const refrescoSegundos = data?.refrescoSegundos || REFRESCO_INICIAL_S;
    useEffect(() => {
        // Una pestaña en segundo plano no consulta.
        const interval = setInterval(() => { if (!document.hidden) fetchStatus(); }, refrescoSegundos * 1000);
        return () => clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- el temporizador solo se reinicia al cambiar el período; fetchStatus cambia con `data` y lo reiniciaría tras cada respuesta
    }, [refrescoSegundos]);

    // El servidor avisa que cambió el estado de algún servicio: se consulta sin indicadores de carga.
    useEventoRealtime('estadoHealth', () => {
        getHealthStatus()
            .then((result) => { setError(null); aplicar(result); })
            .catch(() => { /* se conserva el último diagnóstico visible */ });
    });

    return {
        data, loading, error, lastUpdated, refreshing, pinging, pingResult, cachedAt, refrescoSegundos,
        fetchStatus, handleDianPing,
    };
}

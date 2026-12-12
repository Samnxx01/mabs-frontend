/**
 * @module
 * Carga de los indicadores globales de membresia (movido tal cual desde KPIGlobal).
 * 
 * Capas y carga:
 * - Service: kPIGlobalService (GET /api/membresia/seguridad/listar/membresia/usuario).
 * - Cuando llama: al montar y al pulsar Reintentar. Entrega data, loading, error y fetchData.
 * - Limpieza: NO EXISTE. Cache: NO EXISTE. Realtime: pagos de membresia (recarga silenciosa).
 */
import { useState, useEffect, useCallback } from 'react';
import { getMembresiaSeguridadListarMembresiaUsuario } from '@/app/services/admin/kPIGlobalService';
import { usePagosMembresiaRealtime } from '@/app/realtime/usePagosMembresiaRealtime';

export function useKpiGlobalMembresia<KPIGlobalData>() {
    const [data, setData] = useState<KPIGlobalData | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    /** Lee los indicadores sin marcar el estado previo (nace en loading=true, error=null): seguro desde el efecto de montaje. */
    const leerDatos = useCallback(async () => {
        try {
            const res = await getMembresiaSeguridadListarMembresiaUsuario();
            if (res?.success && res?.data) {
                setData(res.data);
            } else {
                setError('No se pudo obtener la información del dashboard.');
            }
        } catch (err: unknown) {
            setError((err as { message?: string } | null)?.message || 'Error al cargar los datos.');
        } finally {
            setLoading(false);
        }
    }, []);

    /** Reintento manual: marca la carga, limpia el error y vuelve a leer. */
    const fetchData = useCallback(async () => {
        setLoading(true);
        setError(null);
        await leerDatos();
    }, [leerDatos]);

    // eslint-disable-next-line react-hooks/set-state-in-effect -- Falso positivo del analizador: la función invocada no escribe estado antes de su primer await (el estado previo lo marca el ajuste en render o el estado inicial); la lectura debe arrancar aquí.
    useEffect(() => { void leerDatos(); }, [leerDatos]);

    // Un pago cambió: se actualizan las cifras sin indicador de carga; si falla se conservan las visibles.
    usePagosMembresiaRealtime(async () => {
        const res = await getMembresiaSeguridadListarMembresiaUsuario();
        if (res?.success && res?.data) {
            setData(res.data);
            setError(null);
        }
    });

    return { data, loading, error, fetchData };
}

/**
 * @module
 * Carga, metricas, filtro y paginacion en memoria del detalle de membresias (movido tal cual desde KPIUsuarioMembresia).
 * 
 * Capas y carga:
 * - Service: kPIUsuarioMembresiaService (GET /api/membresia/seguridad/listar/membresia).
 * - Realtime: al cambiar un pago de membresia vuelve a consultar sin indicador de carga.
 * - Cuando llama: una vez al montar y al pulsar Reintentar; el filtro y la paginacion son en memoria.
 * - Entrega data, loading, error, metricas, filas filtradas y pagina. Limpieza: NO EXISTE. Cache: NO EXISTE.
 */
import { useState, useEffect, useCallback, useMemo } from 'react';
import { getMembresiaSeguridadListarMembresia } from '@/app/services/admin/kPIUsuarioMembresiaService';
import { usePagosMembresiaRealtime } from '@/app/realtime/usePagosMembresiaRealtime';
import type { RawData } from './kpiUsuarioMembresiaTipos';

export function useKpiUsuarioMembresia(filtro: string) {
    const [data, setData] = useState<RawData | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [pagina, setPagina] = useState(1);
    const POR_PAGINA = 10;

    /** Lee el detalle sin marcar el estado previo (nace en loading=true, error=null): seguro desde el efecto de montaje. */
    const leerDatos = useCallback(async () => {
        try {
            const res = await getMembresiaSeguridadListarMembresia();
            if (res?.success && res?.data) {
                setData(res.data);
            } else {
                setError('No se pudo obtener el detalle de membresías.');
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
        const res = await getMembresiaSeguridadListarMembresia();
        if (res?.success && res?.data) {
            setData(res.data);
            setError(null);
        }
    });

    const metricas = useMemo(() => {
        if (!data) return null;

        const items = data.global ?? [];

        // Activas / Inactivas (estadoMembresia boolean)
        const activas = items.filter(m => m.estadoMembresia).length;
        const inactivas = items.filter(m => !m.estadoMembresia).length;

        // Agrupación por correo de usuario (top 15 para la gráfica)
        const porUsuario = new Map<string, number>();
        items.forEach(m => {
            const correo = m.usuarioId?.correo ?? 'Sin usuario';
            porUsuario.set(correo, (porUsuario.get(correo) ?? 0) + 1);
        });

        const usuariosOrdenados = [...porUsuario.entries()]
            .sort((a, b) => b[1] - a[1])
            .slice(0, 15);

        const chartLabels = usuariosOrdenados.map(([correo]) => correo);
        const chartValues = usuariosOrdenados.map(([, count]) => count);

        // Usuarios únicos con membresía activa
        const activosUnicos = new Set(
            items.filter(m => m.estadoMembresia && m.usuarioId).map(m => m.usuarioId!._id)
        ).size;

        return { activas, inactivas, chartLabels, chartValues, activosUnicos, total: items.length };
    }, [data]);

    const itemsFiltrados = useMemo(() => {
        if (!data) return [];
        const lista = data.membresiasSinReferido ?? [];
        if (!filtro.trim()) return lista;
        const q = filtro.toLowerCase();
        return lista.filter(item => {
            const correo = item.membresia.usuarioId?.correo ?? '';
            const ref = item.membresia.referenciaPersonalizada ?? '';
            return correo.toLowerCase().includes(q) || ref.toLowerCase().includes(q);
        });
    }, [data, filtro]);

    const totalPaginas = Math.max(1, Math.ceil(itemsFiltrados.length / POR_PAGINA));
    const paginaActual = Math.min(pagina, totalPaginas);
    const itemsPagina = itemsFiltrados.slice((paginaActual - 1) * POR_PAGINA, paginaActual * POR_PAGINA);

    // Al cambiar el filtro se vuelve a la primera página: se ajusta durante el render comparando con el filtro previo.
    const [filtroPrevio, setFiltroPrevio] = useState(filtro);
    if (filtroPrevio !== filtro) {
        setFiltroPrevio(filtro);
        setPagina(1);
    }

    return { data, loading, error, fetchData, metricas, itemsFiltrados, totalPaginas, paginaActual, itemsPagina, setPagina, POR_PAGINA };
}

import { useCallback, useEffect, useRef, useState } from 'react';
import { toast } from 'react-toastify';
import carritoService from '@/app/services/carritoService';
import { consultarComprasPorCliente, descargarComprasPorCliente,
  type FiltrosCompras, type ReporteCompras, type CanalCompras, type OrdenCompras, type OpcionCatalogo } from '@/app/services/comprasPorClienteService';

const diaLocal = (hace = 0) => {
  const fecha = new Date(Date.now() - hace * 86400000);
  return new Date(fecha.getTime() - fecha.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
};
const guardarArchivo = (blob: Blob, nombre: string) => {
  const url = URL.createObjectURL(blob);
  const enlace = document.createElement('a');
  enlace.href = url;
  enlace.download = nombre;
  enlace.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
};
const filtrosIniciales = (): FiltrosCompras => ({ desde: diaLocal(89), hasta: diaLocal(), canal: '', orden: '', q: '' });

/** Estado del reporte «Compras por cliente»: filtros en edición, filtros aplicados, página y exportación. */
export function useComprasPorCliente(open: boolean) {
  const [filtros, setFiltros] = useState<FiltrosCompras>(filtrosIniciales);
  const [aplicados, setAplicados] = useState<FiltrosCompras>(filtros);
  const [reporte, setReporte] = useState<ReporteCompras | null>(null);
  const [loading, setLoading] = useState(false), [exportando, setExportando] = useState(false), [error, setError] = useState('');
  const [abierto, setAbierto] = useState<number | null>(null);
  const [canales, setCanales] = useState<OpcionCatalogo<CanalCompras>[]>([]);
  const [ordenes, setOrdenes] = useState<OpcionCatalogo<OrdenCompras>[]>([]);
  const turno = useRef(0);

  const cargar = useCallback(async (consulta: FiltrosCompras, page: number) => {
    const actual = ++turno.current;
    setLoading(true); setError(''); setAbierto(null);
    try {
      const data = await consultarComprasPorCliente(consulta, page);
      if (actual === turno.current) {
        setReporte(data);
        setCanales(data.canales || []); setOrdenes(data.ordenes || []);
        // El backend dice cuál aplicó cuando se le pidió el predeterminado.
        const usados = { canal: data.filtros?.canal ?? consulta.canal, orden: data.filtros?.orden ?? consulta.orden };
        setAplicados({ ...consulta, ...usados });
        setFiltros(prev => ({ ...prev, canal: prev.canal || usados.canal, orden: prev.orden || usados.orden }));
      }
    } catch (err) {
      if (actual === turno.current) { setReporte(null); setError(err instanceof Error ? err.message : 'No se pudo cargar el reporte.'); }
    } finally {
      if (actual === turno.current) setLoading(false);
    }
  }, []);
  // Al abrir se consulta con lo último aplicado; escribir en los filtros no dispara consultas.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { if (open) void cargar(aplicados, 1); }, [open, cargar]);

  const exportar = async () => {
    if (exportando) return;
    setExportando(true);
    // El Excel usa los filtros que se ven, aunque no se haya pulsado «Consultar»; la tabla se pone al día con ellos.
    const consulta = filtros;
    if ((Object.keys(consulta) as (keyof FiltrosCompras)[]).some(campo => consulta[campo] !== aplicados[campo])) void cargar(consulta, 1);
    try {
      guardarArchivo(await descargarComprasPorCliente(consulta), `compras-por-cliente_${consulta.desde}_${consulta.hasta}.xlsx`);
    } catch (err) { toast.error(err instanceof Error ? err.message : 'No se pudo exportar.'); }
    finally { setExportando(false); }
  };

  const descargarComprobante = async (transactionId: string) => {
    try {
      const { blob, fileName } = await carritoService.descargarComprobantePedidoPdf(transactionId);
      guardarArchivo(blob, fileName);
    } catch (err) { toast.error(err instanceof Error ? err.message : 'No se pudo descargar el comprobante.'); }
  };

  return {
    canales, ordenes,
    /** Tras editar un catálogo: vuelve al predeterminado y consulta de nuevo. */
    refrescarCatalogos: () => {
      const limpio: FiltrosCompras = { ...filtros, canal: '', orden: '' };
      setFiltros(limpio);
      void cargar(limpio, 1);
    },
    nombreCanal: (codigo: string) => canales.find(c => c.codigo === codigo)?.nombre || codigo,
    descargarComprobante,
    filtros, reporte, loading, exportando, error, abierto,
    cambiar: <K extends keyof FiltrosCompras>(key: K, value: FiltrosCompras[K]) => setFiltros(prev => ({ ...prev, [key]: value })),
    consultar: () => void cargar(filtros, 1),
    irAPagina: (page: number) => void cargar(aplicados, page),
    alternar: (posicion: number) => setAbierto(prev => (prev === posicion ? null : posicion)),
    exportar,
  };
}

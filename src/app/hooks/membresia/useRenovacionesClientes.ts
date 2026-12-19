import { useCallback, useEffect, useRef, useState } from 'react';
import { listarRenovacionesClientes, type EstadoRenovacion, type RenovacionesClientes } from '@/app/services/admin/renovacionesClientesService';

/**
 * Estado del listado de renovaciones. Consulta solo con la ventana abierta y al cambiar estado, búsqueda o página.
 * Una respuesta que llega después de otra más reciente se descarta.
 */
export function useRenovacionesClientes(abierto: boolean) {
  const [filtro, setFiltro] = useState({ estado: 'APROBADA' as EstadoRenovacion, busqueda: '', pagina: 1 });
  const [datos, setDatos] = useState<RenovacionesClientes | null>(null);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState('');
  const solicitud = useRef(0);

  const cargar = useCallback(async () => {
    const actual = ++solicitud.current;
    setCargando(true);
    setError('');
    try {
      const respuesta = await listarRenovacionesClientes(filtro);
      if (actual === solicitud.current) setDatos(respuesta);
    } catch (causa) {
      if (actual === solicitud.current) { setDatos(null); setError(causa instanceof Error ? causa.message : 'No se pudieron consultar las renovaciones.'); }
    } finally {
      if (actual === solicitud.current) setCargando(false);
    }
  }, [filtro]);

  useEffect(() => { if (abierto) void cargar(); }, [abierto, cargar]);

  return {
    filtro, datos, cargando, error,
    recargar: cargar,
    cambiarEstado: (estado: EstadoRenovacion) => setFiltro(f => ({ ...f, estado, pagina: 1 })),
    buscar: (busqueda: string) => setFiltro(f => ({ ...f, busqueda: busqueda.trim(), pagina: 1 })),
    irAPagina: (pagina: number) => setFiltro(f => ({ ...f, pagina })),
  };
}

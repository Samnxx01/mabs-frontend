import { useCallback, useEffect, useRef, useState } from 'react';
import { usePagosMembresiaRealtime } from '@/app/realtime/usePagosMembresiaRealtime';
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

  const cargar = useCallback(async (silencioso = false) => {
    const actual = ++solicitud.current;
    if (!silencioso) setCargando(true);
    setError('');
    try {
      const respuesta = await listarRenovacionesClientes(filtro);
      if (actual === solicitud.current) setDatos(respuesta);
    } catch (causa) {
      // Una recarga en segundo plano que falla conserva lo que ya se ve.
      if (actual === solicitud.current && !silencioso) { setDatos(null); setError(causa instanceof Error ? causa.message : 'No se pudieron consultar las renovaciones.'); }
    } finally {
      if (actual === solicitud.current) setCargando(false);
    }
  }, [filtro]);

  useEffect(() => { if (abierto) void cargar(); }, [abierto, cargar]);

  // Tiempo real: una renovación pagada o un ajuste de otro administrador actualiza la lista sin spinner.
  usePagosMembresiaRealtime(() => cargar(true), abierto);

  return {
    filtro, datos, cargando, error,
    recargar: () => cargar(),
    cambiarEstado: (estado: EstadoRenovacion) => setFiltro(f => ({ ...f, estado, pagina: 1 })),
    buscar: (busqueda: string) => setFiltro(f => ({ ...f, busqueda: busqueda.trim(), pagina: 1 })),
    irAPagina: (pagina: number) => setFiltro(f => ({ ...f, pagina })),
  };
}

/**
 * Estado del panel de alcance: rutas registradas (con roles y tenants) de cada pestaña y vinculación de sus APIs.
 * Reutiliza el listado de rutas y `prepararAccionRuta`; el alcance se edita con EditarRutaModal.
 */
import { useCallback, useEffect, useState } from 'react';
import { getAllRoutes, type Route } from '@/app/services/routesService';
import { prepararAccionRuta } from '@/app/services/prepararAccionRutaService';
import { autoVinculoHabilitado } from '@/app/services/autoVinculoEstado';
import { aplanarRutas, filasAlcance, type RutaConAlcance, type RutaConComponente } from '@/app/services/compras/vistasConfigDevolucion';

export function useAlcanceConfigDevolucion() {
  const [rutas, setRutas] = useState<Route[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [vinculando, setVinculando] = useState<string | null>(null);

  /** Lee el listado sin marcar `cargando` al inicio (nace en true): seguro desde el efecto de montaje. */
  const leer = useCallback(async () => {
    try {
      const respuesta = await getAllRoutes();
      if (!respuesta.success && !respuesta.data?.length) throw new Error(respuesta.message || 'No se pudo cargar el listado de rutas.');
      setRutas(aplanarRutas((respuesta.data ?? []) as unknown as RutaConComponente[]) as unknown as Route[]);
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudieron cargar las rutas.');
    } finally {
      setCargando(false);
    }
  }, []);

  /** Vuelve a leer el listado mostrando el estado de carga. */
  const recargar = useCallback(async () => {
    setCargando(true);
    await leer();
  }, [leer]);

  // eslint-disable-next-line react-hooks/set-state-in-effect -- Falso positivo del analizador: la función invocada no escribe estado antes de su primer await (el estado previo lo marca el ajuste en render o el estado inicial); la lectura debe arrancar aquí.
  useEffect(() => { void leer(); }, [leer]);

  /** Vincula las APIs del componente a su ruta; lanza con el motivo si falla o si el auto-vínculo está apagado. */
  const vincular = useCallback(async (path: string, componente: string) => {
    if (!autoVinculoHabilitado()) throw new Error('El auto-vínculo está apagado en el servidor: no se puede vincular desde aquí.');
    setVinculando(componente);
    try {
      await prepararAccionRuta(`/${path.replace(/^\/+/, '')}`, componente);
    } finally {
      setVinculando(null);
    }
  }, []);

  const filas = filasAlcance(rutas as unknown as Array<Route & RutaConAlcance>);

  return { rutas, filas, cargando, error, vinculando, recargar, vincular };
}

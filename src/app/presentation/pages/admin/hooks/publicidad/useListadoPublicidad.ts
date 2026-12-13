import { useCallback, useEffect, useRef, useState } from 'react';
import { type Publicidad } from '@/app/presentation/components/admin/publicidadFormTypes';
import { useContenidoPublicoEnVivo } from '@/app/realtime/contenidoPublicoRealtime';
import { getApi } from '@/app/services/admin/publicidadPanelService';
import { LIST_URL } from '../publicidadPanelTipos';

/** Listado de publicidades del panel, con recarga en vivo cuando otra sesión lo cambia. */
export function useListadoPublicidad(setError: (mensaje: string) => void) {
  const [data, setData] = useState<Publicidad[]>([]);
  const [loading, setLoading] = useState(true);

  /** `silent`: recarga en vivo sin spinner ni borrar el error visible (otro admin guardó cambios). */
  // Las recargas en vivo no se acumulan: si ya hay una lectura del listado en curso, solo se anota que falta otra
  // (una sola) para cuando termine, en vez de lanzar una petición pesada por cada evento recibido.
  const lecturaEnCursoRef = useRef(false);
  const recargaPendienteRef = useRef(false);
  // Turnos pedido y aplicado: una respuesta anterior a la que ya se ve se descarta.
  const pedidaRef = useRef(0);
  const aplicadaRef = useRef(0);
  /** Hace la lectura; quien la invoque decide antes si marca carga y limpia el error. */
  const leer = useCallback(function leerListado(silent: boolean): Promise<void> {
    lecturaEnCursoRef.current = true;
    const turno = ++pedidaRef.current;
    return getApi(LIST_URL)
      .then((res) => {
        if (turno < aplicadaRef.current) return;
        aplicadaRef.current = turno;
        setData(res?.publicidades || res?.publicidad || []);
      })
      .catch((err) => {
        if (!silent && turno > aplicadaRef.current) setError((err as Error).message || 'Error al cargar datos');
      })
      .finally(() => {
        if (!silent) setLoading(false);
        lecturaEnCursoRef.current = false;
        if (recargaPendienteRef.current) {
          recargaPendienteRef.current = false;
          void leerListado(true);
        }
      });
  }, [setError]);

  const fetchData = useCallback((silent = false): Promise<void> => {
    if (silent && lecturaEnCursoRef.current) {
      recargaPendienteRef.current = true;
      return Promise.resolve();
    }
    if (!silent) {
      setLoading(true);
      setError('');
    }
    return leer(silent);
  }, [leer, setError]);

  useEffect(() => {
    void leer(false);
  }, [leer]);

  // El listado del admin también se mantiene al día cuando otra sesión guarda, activa o elimina.
  useContenidoPublicoEnVivo('home-contenido', () => { void fetchData(true); });

  return { data, loading, fetchData };
}

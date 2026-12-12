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
  const fetchData = useCallback(async function leerListado(silent = false): Promise<void> {
    if (silent && lecturaEnCursoRef.current) {
      recargaPendienteRef.current = true;
      return;
    }
    lecturaEnCursoRef.current = true;
    if (!silent) {
      setLoading(true);
      setError('');
    }
    try {
      const res = await getApi(LIST_URL);
      setData(res?.publicidades || res?.publicidad || []);
    } catch (err) {
      if (!silent) setError((err as Error).message || 'Error al cargar datos');
    } finally {
      if (!silent) setLoading(false);
      lecturaEnCursoRef.current = false;
      if (recargaPendienteRef.current) {
        recargaPendienteRef.current = false;
        void leerListado(true);
      }
    }
  }, [setError]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- carga asíncrona compartida con acciones y tiempo real: marca la carga al iniciar y escribe el resultado al resolver; el efecto solo dispara la petición (reescribirlo cambiaría cuándo se pide)
    void fetchData();
  }, [fetchData]);

  // El listado del admin también se mantiene al día cuando otra sesión guarda, activa o elimina.
  useContenidoPublicoEnVivo('home-contenido', () => { void fetchData(true); });

  return { data, loading, fetchData };
}

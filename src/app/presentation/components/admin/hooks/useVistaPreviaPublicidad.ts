/**
 * Carga de la vista previa de publicidad tal como la resuelve el endpoint público.
 */
import { useCallback, useEffect, useState } from 'react';
import {
  obtenerPublicidadModalActiva,
  type PublicidadModal,
} from '@/app/services/contenidoDestacadoService';
import { useContenidoPublicoEnVivo } from '@/app/realtime/contenidoPublicoRealtime';

export interface PublicidadPreviewTarget {
  /** Etiqueta del registro a resolver contra el endpoint público. */
  etiqueta?: string;
  /** Ruta de la sección a previsualizar, tal como la resolvería la página. */
  seccionPath?: string;
}

export function useVistaPreviaPublicidad(open: boolean, target: PublicidadPreviewTarget | null) {
  const [publicidad, setPublicidad] = useState<PublicidadModal | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const etiqueta = target?.etiqueta || '';
  const seccionPath = target?.seccionPath || '';

  const cargar = useCallback(async (silent = false) => {
    if (!etiqueta && !seccionPath) return;
    if (!silent) {
      setLoading(true);
      setError('');
    }

    try {
      // Se consulta como visitante anónimo: es lo que verá el público en la página.
      const resultado = await obtenerPublicidadModalActiva(
        etiqueta
          ? { etiqueta, comoVisitante: true }
          : { path: seccionPath, seccionPath, comoVisitante: true }
      );
      setPublicidad(resultado);
    } catch (err) {
      if (silent) return;
      setError((err as { message?: string } | null)?.message || 'No se pudo cargar la vista previa');
      setPublicidad(null);
    } finally {
      if (!silent) setLoading(false);
    }
  }, [etiqueta, seccionPath]);

  useEffect(() => {
    if (open) void cargar();
  }, [open, cargar]);

  // Si el contenido cambia mientras la vista previa está abierta, se actualiza sola.
  useContenidoPublicoEnVivo('home-contenido', () => {
    if (open) void cargar(true);
  });

  const esSeccion = Boolean(publicidad?.seccionPath);
  /** Las secciones con imagen de fondo, solo texto o banner adaptable se pintan como tarjeta. */
  const usaTarjeta = esSeccion && Boolean(publicidad
    && (publicidad.imagenModo === 'FONDO' || publicidad.imagenModo === 'TEXTO' || publicidad.bannerResponsive));

  return { publicidad, loading, error, etiqueta, seccionPath, esSeccion, usaTarjeta, cargar };
}

/**
 * Carga de la vista previa de publicidad tal como la resuelve el endpoint público.
 */
import { useCallback, useEffect, useState } from 'react';
import {
  obtenerPublicidadModalActiva,
  type PublicidadModal,
} from '@/app/services/contenidoDestacadoService';
import { useContenidoPublicoEnVivo } from '@/app/realtime/contenidoPublicoRealtime';
import { useAjustarAlCambiar } from '@/app/hooks/useAjustarAlCambiar';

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

  /** Consulta con promesas (los setState quedan dentro de callbacks); los indicadores los enciende `cargar` o el ajuste de abajo. */
  const consultar = useCallback((silent: boolean): Promise<void> => {
    if (!etiqueta && !seccionPath) return Promise.resolve();
    // Se consulta como visitante anónimo: es lo que verá el público en la página.
    return obtenerPublicidadModalActiva(
      etiqueta
        ? { etiqueta, comoVisitante: true }
        : { path: seccionPath, seccionPath, comoVisitante: true }
    )
      .then(setPublicidad)
      .catch((err: unknown) => {
        if (silent) return;
        setError((err as { message?: string } | null)?.message || 'No se pudo cargar la vista previa');
        setPublicidad(null);
      })
      .finally(() => {
        if (!silent) setLoading(false);
      });
  }, [etiqueta, seccionPath]);

  const cargar = useCallback(async (silent = false) => {
    if (!etiqueta && !seccionPath) return;
    if (!silent) {
      setLoading(true);
      setError('');
    }
    await consultar(silent);
  }, [etiqueta, seccionPath, consultar]);

  // Al abrir (o cambiar el destino) se enciende la carga y se limpia el error durante el render.
  useAjustarAlCambiar([open, etiqueta, seccionPath], () => {
    if (open && (etiqueta || seccionPath)) {
      setLoading(true);
      setError('');
    }
  }, { incluirMontaje: true });

  useEffect(() => {
    if (open) void consultar(false);
  }, [open, consultar]);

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

/**
 * Carga de la vista previa de publicidad tal como la resuelve el endpoint público.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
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

  // Destino vigente y turnos: lo que responda para otro registro, o más viejo que lo visible, se descarta.
  const destino = `${etiqueta}|${seccionPath}`;
  const destinoRef = useRef(destino);
  useEffect(() => { destinoRef.current = destino; }, [destino]);
  const pedidaRef = useRef(0);
  const aplicadaRef = useRef(0);

  /** Consulta con promesas (los setState quedan dentro de callbacks); los indicadores los enciende `cargar` o el ajuste de abajo. */
  const consultar = useCallback((silent: boolean): Promise<void> => {
    if (!etiqueta && !seccionPath) return Promise.resolve();
    const turno = ++pedidaRef.current;
    const vigente = () => destinoRef.current === destino;
    // Se consulta como visitante anónimo: es lo que verá el público en la página.
    return obtenerPublicidadModalActiva(
      etiqueta
        ? { etiqueta, comoVisitante: true }
        : { path: seccionPath, seccionPath, comoVisitante: true }
    )
      .then((respuesta) => {
        if (!vigente() || turno < aplicadaRef.current) return;
        aplicadaRef.current = turno;
        setPublicidad(respuesta);
      })
      .catch((err: unknown) => {
        if (silent || !vigente() || turno < aplicadaRef.current) return;
        setError((err as { message?: string } | null)?.message || 'No se pudo cargar la vista previa');
        setPublicidad(null);
      })
      .finally(() => {
        if (!silent && vigente()) setLoading(false);
      });
  }, [etiqueta, seccionPath, destino]);

  const cargar = useCallback(async (silent = false) => {
    if (!etiqueta && !seccionPath) return;
    if (!silent) {
      setLoading(true);
      setError('');
    }
    await consultar(silent);
  }, [etiqueta, seccionPath, consultar]);

  // Con otro destino no se conserva el contenido anterior (al cerrar sí, para la animación de salida).
  const [ultimoDestino, setUltimoDestino] = useState(destino);
  if ((etiqueta || seccionPath) && ultimoDestino !== destino) {
    setUltimoDestino(destino);
    setPublicidad(null);
  }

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

/**
 * Estado de carga de una imagen nativa: solo pasa a «lista» cuando terminó de decodificarse.
 */
import { useEffect, useRef, useState, type SyntheticEvent } from 'react';
import { decodificarImagen } from '@/app/utils/precargarImagen';

type EventoImagen = SyntheticEvent<HTMLImageElement, Event>;

/**
 * @param onLoad Manejador del consumidor, se invoca antes de decodificar.
 * @param onError Manejador del consumidor; puede sustituir el `src` por un respaldo.
 */
export function useEstadoCargaImagen(
  onLoad?: (event: EventoImagen) => void,
  onError?: (event: EventoImagen) => void,
) {
  const image = useRef<HTMLImageElement>(null);
  const version = useRef(0);
  const montada = useRef(true);
  const [estado, setEstado] = useState<'cargando' | 'lista' | 'error'>('cargando');
  const preparar = async (element: HTMLImageElement) => {
    const intento = ++version.current;
    const origen = element.currentSrc || element.src;
    setEstado('cargando');
    try {
      await decodificarImagen(element);
      if (montada.current && intento === version.current && origen === (element.currentSrc || element.src)) setEstado('lista');
    } catch {
      if (montada.current && intento === version.current && origen === (element.currentSrc || element.src)) setEstado('error');
    }
  };
  useEffect(() => {
    montada.current = true;
    const element = image.current;
    if (element?.complete && (element.currentSrc || element.src)) void preparar(element);
    // El contador del ref se invalida al limpiar el efecto; no es un nodo del DOM.
    const versionCierre = version; return () => { montada.current = false; versionCierre.current++; };
  }, []);

  const alCargar = (event: EventoImagen) => {
    const element = event.currentTarget;
    onLoad?.(event);
    if (element.complete) void preparar(element);
  };
  const alFallar = (event: EventoImagen) => {
    version.current++;
    const element = event.currentTarget;
    const anterior = element.src;
    onError?.(event);
    setEstado(element.src !== anterior ? 'cargando' : 'error');
  };

  return { image, estado, alCargar, alFallar };
}

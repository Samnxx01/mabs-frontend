import { useEffect, useRef } from 'react';
import { EVENTOS_DOMINIO, type DetalleEventoDominio, type EventoDominio } from './eventosDominioRealtime';

const DEBOUNCE_MS = 200;

/**
 * Ejecuta `alCambiar` cuando el servidor invalida alguno de los `eventos`. Varias señales seguidas se agrupan en
 * una sola recarga. No abre conexiones ni muestra avisos: solo pide volver a consultar con el JWT propio.
 * @param eventos Clave o claves de `EVENTOS_DOMINIO` que afectan a la pantalla.
 * @param alCambiar Recarga silenciosa de la pantalla; recibe el detalle de la última señal.
 * EN: Debounced subscription to backend invalidation events.
 */
export const useEventoRealtime = (
  eventos: EventoDominio | EventoDominio[],
  alCambiar: (detalle: DetalleEventoDominio) => void,
): void => {
  const alCambiarRef = useRef(alCambiar);
  useEffect(() => { alCambiarRef.current = alCambiar; }); // refleja la última versión sin escribir el ref durante el render
  // Clave estable: un arreglo literal nuevo en cada render no debe volver a suscribir.
  const clave = ([] as EventoDominio[]).concat(eventos).join('|');

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | null = null;
    const manejador = (evento: Event): void => {
      const detalle = (evento as CustomEvent<DetalleEventoDominio>).detail ?? {};
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => { timer = null; alCambiarRef.current(detalle); }, DEBOUNCE_MS);
    };
    const nombres = (clave.split('|') as EventoDominio[]).map((evento) => EVENTOS_DOMINIO[evento].browser);
    nombres.forEach((nombre) => window.addEventListener(nombre, manejador));
    return () => {
      if (timer) clearTimeout(timer);
      nombres.forEach((nombre) => window.removeEventListener(nombre, manejador));
    };
  }, [clave]);
};

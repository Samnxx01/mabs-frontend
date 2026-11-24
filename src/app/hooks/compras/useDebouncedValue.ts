/**
 * Hook de debounce (§12.2: búsqueda con debounce de 300 ms). Devuelve el valor con retraso; cada cambio rápido
 * reinicia el temporizador, así la clave de caché (y por tanto la petición) cambia solo cuando el usuario pausa.
 * EN: Debounced value hook (default 300 ms).
 */
import { useEffect, useState } from 'react';

/** Retraso estándar de las búsquedas del módulo. */
export const DEBOUNCE_BUSQUEDA_MS = 300;

/**
 * @param valor Valor que cambia en cada pulsación.
 * @param retrasoMs Milisegundos de espera (300 por defecto).
 * @returns El valor estabilizado.
 */
export function useDebouncedValue<T>(valor: T, retrasoMs: number = DEBOUNCE_BUSQUEDA_MS): T {
  const [estable, setEstable] = useState(valor);
  useEffect(() => {
    const t = setTimeout(() => setEstable(valor), retrasoMs);
    return () => clearTimeout(t);
  }, [valor, retrasoMs]);
  return estable;
}

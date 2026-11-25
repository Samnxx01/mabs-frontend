import { useCallback, useState } from 'react';
import type { EstadoSincronizacion } from '../types/clavesSistema.types';

/**
 * Estado de una sincronización desde el .env (claves o URLs). `consultar` y `ejecutar` deben ser funciones estables.
 * Si el usuario no tiene alcance sobre ella, su estado queda en null y la tarjeta no se muestra.
 */
export function useSincronizacion(
  consultar: () => Promise<EstadoSincronizacion | null>,
  ejecutar: () => Promise<number>,
) {
  const [estado, setEstado] = useState<EstadoSincronizacion | null>(null);
  const [sincronizando, setSincronizando] = useState(false);

  const recargar = useCallback(async () => {
    try {
      setEstado(await consultar());
    } catch {
      setEstado(null);
    }
  }, [consultar]);

  /** Ejecuta la copia y devuelve cuántas se crearon. */
  const sincronizar = useCallback(async () => {
    setSincronizando(true);
    try {
      return await ejecutar();
    } finally {
      await recargar();
      setSincronizando(false);
    }
  }, [ejecutar, recargar]);

  return { estado, sincronizando, recargar, sincronizar };
}

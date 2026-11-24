/**
 * Puente de tiempo real del módulo de compras (§11.3 / §12.1). Escucha los eventos que `realtime/dataRealtime.ts`
 * reenvía desde la ÚNICA conexión socket y solo invalida la caché del store (`comprasInvalidacion`). Sin polling.
 *
 * Se instala una sola vez por pestaña (contador de usos): varias pantallas montadas no duplican listeners.
 * Eventos: devolucion-compra:actualizada, nota-compra:actualizada, dian-config:invalidada, dian:alerta-resolucion,
 * inventario:invalidado y parametrizacion:invalidada.
 * EN: Realtime bridge that only invalidates the purchasing cache store.
 */
import { useEffect } from 'react';
import {
  DEVOLUCION_COMPRA_BROWSER_EVENT, DIAN_ALERTA_BROWSER_EVENT, DIAN_CONFIG_BROWSER_EVENT, INVENTARIO_BROWSER_EVENT,
  NOTA_COMPRA_BROWSER_EVENT, PARAMETRIZACION_BROWSER_EVENT,
} from '@/app/realtime/dataRealtime';
import { invalidarPorEvento, type DetalleEventoCompras, type EventoCompras } from '@/app/stores/comprasInvalidacion';

const EVENTOS: Array<[string, EventoCompras]> = [
  [DEVOLUCION_COMPRA_BROWSER_EVENT, 'devolucion-compra'],
  [NOTA_COMPRA_BROWSER_EVENT, 'nota-compra'],
  [DIAN_CONFIG_BROWSER_EVENT, 'dian-config'],
  [DIAN_ALERTA_BROWSER_EVENT, 'dian-alerta'],
  [INVENTARIO_BROWSER_EVENT, 'inventario'],
  [PARAMETRIZACION_BROWSER_EVENT, 'parametrizacion'],
];

let usos = 0;
let quitar: (() => void) | null = null;

/** Registra los listeners de ventana una sola vez. @returns Función que los retira. */
function instalar(): () => void {
  const manejadores = EVENTOS.map(([nombre, tipo]) => {
    const fn = (e: Event): void => invalidarPorEvento(tipo, ((e as CustomEvent<DetalleEventoCompras>).detail ?? {}));
    window.addEventListener(nombre, fn);
    return () => window.removeEventListener(nombre, fn);
  });
  return () => manejadores.forEach((q) => q());
}

/** Monta el puente mientras la pantalla esté visible. Llamar una vez por pantalla del módulo. */
export function useComprasRealtime(): void {
  useEffect(() => {
    usos += 1;
    if (usos === 1) quitar = instalar();
    return () => {
      usos -= 1;
      if (usos === 0 && quitar) { quitar(); quitar = null; }
    };
  }, []);
}

/**
 * Mapa evento de tiempo real -> claves de caché a invalidar (§11.3 y §12.1 del diseño).
 *
 * Regla: el socket NUNCA pide datos; solo marca como obsoletas las claves del store que afecta el evento
 * (por `scopes` o por `id`). La recarga la hacen los hooks activos con el JWT del usuario. Funciones puras y
 * sin DOM para poder probarlas sin navegador.
 * EN: Maps realtime events to cache-key invalidations. Pure, no DOM.
 */
import { CLAVES_COMPRAS, comprasCacheStore } from './comprasCacheStore';

/** Tipos de evento que escucha el módulo (ya reenviados por `realtime/dataRealtime.ts`). */
export type EventoCompras = 'devolucion-compra' | 'nota-compra' | 'dian-config' | 'dian-alerta' | 'inventario' | 'parametrizacion';

/** Carga útil mínima de los eventos (sin datos sensibles; §11.3 punto 4). */
export interface DetalleEventoCompras {
  id?: string;
  scopes?: string[];
}

/**
 * Calcula los prefijos de clave afectados por un evento.
 * @param tipo Tipo de evento.
 * @param detalle `id` (id público del documento) y `scopes`.
 * @returns Prefijos a invalidar (`'*'` = todo el módulo).
 */
export function prefijosAInvalidar(tipo: EventoCompras, detalle: DetalleEventoCompras = {}): string[] {
  const scopes = detalle.scopes ?? [];
  const todo = scopes.includes('*');
  const id = detalle.id ? String(detalle.id) : '';
  const out = new Set<string>();
  switch (tipo) {
    case 'devolucion-compra':
      // Lista siempre (cambió estado/totales); detalle solo del documento afectado si viene `id`.
      out.add(CLAVES_COMPRAS.devolucionesLista);
      out.add(id ? `${CLAVES_COMPRAS.devolucionDetalle}${id}` : CLAVES_COMPRAS.devolucionDetalle);
      out.add(CLAVES_COMPRAS.devolucionDisponible);
      if (todo) out.add(CLAVES_COMPRAS.devolucionesTodo);
      break;
    case 'nota-compra':
      out.add(CLAVES_COMPRAS.notasLista);
      out.add(id ? `${CLAVES_COMPRAS.notaDetalle}${id}` : CLAVES_COMPRAS.notaDetalle);
      out.add(CLAVES_COMPRAS.notasResumen);
      if (todo) out.add(CLAVES_COMPRAS.notasTodo);
      break;
    case 'dian-config':
      out.add(CLAVES_COMPRAS.dianTodo);
      break;
    case 'dian-alerta':
      out.add(CLAVES_COMPRAS.dianAlertas);
      break;
    case 'inventario':
      // Escritura bajo /api/inventario: el backend informa qué scopes tocó.
      if (todo || scopes.includes('devoluciones-compra')) { out.add(CLAVES_COMPRAS.devolucionesTodo); out.add(CLAVES_COMPRAS.catalogos); }
      if (todo || scopes.includes('notas-compra')) { out.add(CLAVES_COMPRAS.notasTodo); out.add(CLAVES_COMPRAS.catalogos); }
      // Compras/stock/movimientos cambian lo devolvible de una recepción.
      if (todo || scopes.includes('compras') || scopes.includes('stock') || scopes.includes('movimientos')) out.add(CLAVES_COMPRAS.devolucionDisponible);
      break;
    case 'parametrizacion':
      // Catálogos (motivos, tipos, conceptos, estados) se refrescan cuando cambia la parametrización.
      out.add(CLAVES_COMPRAS.catalogos);
      break;
    default:
      break;
  }
  return [...out];
}

/**
 * Aplica un evento al store: marca obsoletas las claves afectadas. No dispara ninguna petición por sí mismo.
 * @param tipo Tipo de evento.
 * @param detalle Carga útil del evento.
 */
export function invalidarPorEvento(tipo: EventoCompras, detalle: DetalleEventoCompras = {}): void {
  prefijosAInvalidar(tipo, detalle).forEach((p) => comprasCacheStore.invalidar(p));
}

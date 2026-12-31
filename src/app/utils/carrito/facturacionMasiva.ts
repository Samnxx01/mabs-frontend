/**
 * Reglas puras (sin React ni HTTP) de la facturación electrónica masiva de Pedidos aprobados: qué pedido se puede
 * construir o transmitir y cómo se recorre el lote sin duplicar. El backend vuelve a validar cada caso.
 * EN: Pure rules for bulk building and sending of electronic invoices.
 */

/** Estados de transmisión desde los que se puede enviar; PENDING, SENT y ACCEPTED nunca se reenvían. */
const ESTADOS_TRANSMITIBLES: readonly string[] = ['NOT_REQUESTED', 'FAILED', 'REJECTED'];

/** Datos mínimos del pedido para decidir las acciones del lote. */
export interface PedidoFacturable {
  id: string;
  invoiceNumber?: string | null;
  invoiceEstado?: string | null;
  facturaElectronica?: { id?: string | null; estadoTransmision?: string | null } | null;
}

/** Un pedido con la factura anulada no entra en ningún lote. */
export function seleccionable(pedido: PedidoFacturable): boolean {
  return String(pedido.invoiceEstado || '').toUpperCase() !== 'CANCELADO';
}

/** Solo los pedidos sin factura electrónica: la existente no se vuelve a construir. */
export function puedeConstruir(pedido: PedidoFacturable): boolean {
  return seleccionable(pedido) && !pedido.facturaElectronica?.id;
}

/** Solo facturas ya construidas que todavía no se han enviado o cuyo envío falló o fue rechazado. */
export function puedeTransmitir(pedido: PedidoFacturable): boolean {
  if (!seleccionable(pedido) || !pedido.facturaElectronica?.id) return false;
  return ESTADOS_TRANSMITIBLES.includes(String(pedido.facturaElectronica.estadoTransmision || 'NOT_REQUESTED').toUpperCase());
}

/** Resultado de un lote. `omitidos` son los que otro proceso ya había atendido. */
export interface ResultadoLote {
  exitosos: number;
  omitidos: number;
  fallidos: { id: string; numero: string; motivo: string }[];
  /** Pedidos que quedaron sin procesar porque el lote se detuvo. */
  sinProcesar: number;
}

/**
 * Procesa el lote en serie (un consecutivo a la vez). Un fallo no detiene los demás, salvo el límite de peticiones (429),
 * porque los siguientes también fallarían.
 */
export async function procesarEnSerie<T extends PedidoFacturable>(
  pedidos: readonly T[],
  accion: (pedido: T) => Promise<'hecho' | 'omitido'>,
  { debeDetener = () => false, alAvanzar }: { debeDetener?: () => boolean; alAvanzar?: (procesados: number) => void } = {},
): Promise<ResultadoLote> {
  const resultado: ResultadoLote = { exitosos: 0, omitidos: 0, fallidos: [], sinProcesar: 0 };
  for (let i = 0; i < pedidos.length; i += 1) {
    if (debeDetener()) {
      resultado.sinProcesar = pedidos.length - i;
      break;
    }
    const pedido = pedidos[i];
    try {
      if (await accion(pedido) === 'omitido') resultado.omitidos += 1;
      else resultado.exitosos += 1;
    } catch (error) {
      resultado.fallidos.push({
        id: pedido.id,
        numero: pedido.invoiceNumber || pedido.id,
        motivo: error instanceof Error ? error.message : 'Error desconocido',
      });
      if ((error as { status?: number })?.status === 429) {
        resultado.sinProcesar = pedidos.length - i - 1;
        break;
      }
    }
    alAvanzar?.(i + 1);
  }
  return resultado;
}

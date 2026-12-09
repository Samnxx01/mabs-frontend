/**
 * Traduce la respuesta cruda de Wompi guardada en una auditoría a un resumen legible (estado en lenguaje claro, datos
 * principales y motivo), sin React ni HTTP. Entiende la transacción estándar de Wompi (`data.transaction`, `transaction`
 * o el objeto plano) y el cierre automático por vencimiento que registra el sistema (`expiredByJob`).
 * El JSON completo sigue disponible aparte para quien lo necesite.
 */

export type TonoWompi = 'ok' | 'error' | 'aviso' | 'neutro';

export interface DatoWompi { etiqueta: string; valor: string; mono?: boolean }

export interface ResumenWompi {
  /** Estado original de Wompi (APPROVED, DECLINED…) o cadena vacía. */
  estado: string;
  titulo: string;
  descripcion: string;
  tono: TonoWompi;
  datos: DatoWompi[];
  /** Mensaje de Wompi sobre el resultado (p. ej. por qué se rechazó), si lo trae. */
  motivo: string | null;
}

const ESTADOS: Record<string, { titulo: string; descripcion: string; tono: TonoWompi }> = {
  APPROVED: { titulo: 'Pago aprobado', descripcion: 'Wompi confirmó el pago.', tono: 'ok' },
  DECLINED: { titulo: 'Pago rechazado', descripcion: 'La entidad financiera no aprobó el pago.', tono: 'error' },
  VOIDED: { titulo: 'Pago anulado', descripcion: 'El pago fue anulado después de aprobarse.', tono: 'aviso' },
  ERROR: { titulo: 'Error en el pago', descripcion: 'Ocurrió un error al procesar el pago.', tono: 'error' },
  PENDING: { titulo: 'Pago pendiente', descripcion: 'Wompi todavía espera la confirmación de la entidad.', tono: 'aviso' },
  CREATED: { titulo: 'Pago iniciado', descripcion: 'Se generó el cobro, pero el cliente no lo completó.', tono: 'aviso' },
};

const METODOS: Record<string, string> = {
  CARD: 'Tarjeta', PSE: 'PSE (débito bancario)', NEQUI: 'Nequi', DAVIPLATA: 'Daviplata',
  BANCOLOMBIA_TRANSFER: 'Transferencia Bancolombia', BANCOLOMBIA_COLLECT: 'Corresponsal Bancolombia',
  BANCOLOMBIA_QR: 'QR Bancolombia', PCOL: 'Puntos Colombia', SU_PLUS: 'Su+ Pay',
};

type Objeto = Record<string, unknown>;
const esObjeto = (v: unknown): v is Objeto => typeof v === 'object' && v !== null && !Array.isArray(v);

/** Primer valor de texto o número no vacío entre varias claves posibles. */
function tomar(obj: Objeto, ...claves: string[]): string | null {
  for (const clave of claves) {
    const v = obj[clave];
    if ((typeof v === 'string' && v.trim()) || typeof v === 'number') return String(v).trim();
  }
  return null;
}

/** Fecha ISO a hora de Colombia (mismo formato que el resto de la app); si no es una fecha válida devuelve el texto tal cual. */
function fecha(valor: string | null): string | null {
  if (!valor) return null;
  const d = new Date(valor);
  if (Number.isNaN(d.getTime())) return valor;
  return d.toLocaleString('es-CO', { timeZone: 'America/Bogota', day: '2-digit', month: '2-digit', year: 'numeric', hour: 'numeric', minute: '2-digit', hour12: true });
}

/** Monto en centavos a pesos con formato local. */
function monto(centavos: string | null, moneda: string | null): string | null {
  const n = Number(centavos);
  if (!centavos || !Number.isFinite(n)) return null;
  const texto = new Intl.NumberFormat('es-CO', { style: 'currency', currency: moneda || 'COP', maximumFractionDigits: 0 }).format(n / 100);
  return texto;
}

/** Ubica la transacción dentro de la respuesta: `data.transaction`, `transaction` o el propio objeto. */
function ubicarTransaccion(resp: Objeto): Objeto {
  const data = esObjeto(resp.data) ? resp.data : null;
  if (data && esObjeto(data.transaction)) return data.transaction;
  if (esObjeto(resp.transaction)) return resp.transaction;
  return resp;
}

/**
 * Resumen legible de la respuesta de Wompi. Nunca lanza: con datos inesperados devuelve lo que pudo leer.
 * @param respuesta Objeto `wompiResponse` de la auditoría (puede ser null).
 */
export function resumirRespuestaWompi(respuesta: Record<string, unknown> | null | undefined): ResumenWompi {
  const raiz: Objeto = esObjeto(respuesta) ? respuesta : {};
  const t = ubicarTransaccion(raiz);
  const estado = (tomar(t, 'status') || tomar(raiz, 'status') || '').toUpperCase();
  const expiradaPorSistema = raiz.expiredByJob === true || t.expiredByJob === true;
  const minutos = tomar(raiz, 'expirationMinutes') || tomar(t, 'expirationMinutes');

  let base = ESTADOS[estado] ?? { titulo: estado ? `Estado ${estado}` : 'Sin estado', descripcion: 'Wompi no informó un estado conocido.', tono: 'neutro' as TonoWompi };
  if (expiradaPorSistema) {
    base = {
      titulo: 'Pago expirado',
      descripcion: `Se cerró automáticamente porque el cliente no completó el pago${minutos ? ` en ${minutos} minutos` : ''}.`,
      tono: 'aviso',
    };
  }

  const extra = esObjeto(t.payment_method) && esObjeto(t.payment_method.extra) ? t.payment_method.extra : {};
  const tipoMetodo = tomar(t, 'payment_method_type', 'paymentMethodType') || (esObjeto(t.payment_method) ? tomar(t.payment_method, 'type') : null);
  const tarjeta = [tomar(extra, 'brand'), tomar(extra, 'last_four') ? `terminada en ${tomar(extra, 'last_four')}` : null].filter(Boolean).join(' ');

  const candidatos: Array<[string, string | null, boolean?]> = [
    ['Referencia', tomar(t, 'reference') || tomar(raiz, 'reference'), true],
    ['Transacción', tomar(t, 'id', 'transactionId'), true],
    ['Monto', monto(tomar(t, 'amount_in_cents', 'amountInCents'), tomar(t, 'currency'))],
    ['Método de pago', tipoMetodo ? (METODOS[tipoMetodo.toUpperCase()] || tipoMetodo) : null],
    ['Tarjeta', tarjeta || null],
    ['Titular', tomar(extra, 'card_holder', 'name')],
    ['Correo del cliente', tomar(t, 'customer_email', 'customerEmail')],
    ['Creado', fecha(tomar(t, 'created_at', 'createdAt'))],
    ['Finalizado', fecha(tomar(t, 'finalized_at', 'finalizedAt'))],
    ['Venció', fecha(tomar(raiz, 'expiredAt') || tomar(t, 'expiredAt'))],
    ['Estado anterior', ((): string | null => { const p = tomar(raiz, 'previousStatus'); return p ? (ESTADOS[p.toUpperCase()]?.titulo || p) : null; })()],
  ];
  const datos = candidatos.filter((c): c is [string, string, boolean | undefined] => Boolean(c[1])).map(([etiqueta, valor, mono]) => ({ etiqueta, valor, mono }));

  return { estado, titulo: base.titulo, descripcion: base.descripcion, tono: base.tono, datos, motivo: tomar(t, 'status_message', 'statusMessage') };
}

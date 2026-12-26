/**
 * Reglas puras del selector de devolución de compra en las notas (ajuste a documento soporte e importación de XML).
 * Sin React ni HTTP: recibe las devoluciones ya mapeadas por el service.
 *
 * El backend permite crear la nota con cualquier devolución, pero al APLICAR una nota cuyo concepto exige devolución
 * (p. ej. NC_DEVOLUCION) la devolución debe estar DESPACHADA o en un estado posterior
 * (`ESTADOS_DESPACHADA` de `devolucionCompraIntegracionService.js`); por eso aquí solo se avisa, no se bloquea.
 * EN: Pure rules for the purchase-return picker used by purchase notes.
 */

/** Espejo de `ESTADOS_DESPACHADA` del backend: estados que cuentan como despachada para aplicar la nota. */
export const ESTADOS_DESPACHADA_NOTA: readonly string[] = ['DESPACHADA', 'NOTA_CREDITO_RECIBIDA', 'CERRADA'];

/** Estados que no tiene sentido vincular a una nota (la devolución no seguirá su curso). */
export const ESTADOS_EXCLUIDOS_NOTA: readonly string[] = ['ANULADA', 'RECHAZADA'];

/** Datos mínimos de una devolución para el selector (subconjunto de `DevolucionVista`). */
export interface DevolucionParaNota {
  id: string;
  numero: string;
  estadoCodigo: string;
  totalTexto: string;
  creadaTexto: string;
}

/** Opción del `<select>` de devolución. */
export interface OpcionDevolucionNota {
  valor: string;
  etiqueta: string;
}

const mayus = (v: string): string => String(v || '').trim().toUpperCase();

/** Indica si la devolución ya cuenta como despachada para aplicar la nota. */
export const devolucionDespachada = (estadoCodigo: string): boolean => ESTADOS_DESPACHADA_NOTA.includes(mayus(estadoCodigo));

/**
 * Opciones del selector: excluye anuladas/rechazadas y muestra número, estado y total.
 * Conserva la devolución ya elegida aunque haya quedado excluida, para no perder el valor del formulario en silencio.
 */
export function opcionesDevolucionNota(devoluciones: DevolucionParaNota[], elegidaId = ''): OpcionDevolucionNota[] {
  return devoluciones
    .filter((d) => d.id && (d.id === elegidaId || !ESTADOS_EXCLUIDOS_NOTA.includes(mayus(d.estadoCodigo))))
    .map((d) => ({
      valor: d.id,
      etiqueta: [d.numero || d.id, mayus(d.estadoCodigo) || 'SIN ESTADO', d.totalTexto, d.creadaTexto].filter(Boolean).join(' · '),
    }));
}

/**
 * Aviso para la devolución elegida; null si no hay elegida o ya está despachada.
 * EN: Hint shown when the chosen return is not dispatched yet.
 */
export function avisoDevolucionNota(devoluciones: DevolucionParaNota[], elegidaId: string): string | null {
  if (!elegidaId) return null;
  const d = devoluciones.find((x) => x.id === elegidaId);
  if (!d) return null;
  if (devolucionDespachada(d.estadoCodigo)) return null;
  return `La devolución ${d.numero} está en ${mayus(d.estadoCodigo) || 'un estado sin código'}: la nota se puede registrar, pero solo se aplica (y mueve kardex) cuando la devolución esté DESPACHADA.`;
}

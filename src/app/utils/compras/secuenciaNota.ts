/**
 * Reglas de presentación de la secuencia de notas crédito/débito de compras (puras, sin React ni HTTP).
 * La regla real vive en el backend (`PUT /api/inventario/compras/notas/config/secuencias/{naturaleza}`); aquí solo se
 * anticipa el error y se arma la vista previa del número.
 * EN: Presentation rules for purchase-note numbering settings.
 */

export type NaturalezaNota = 'CREDITO' | 'DEBITO';

/** Secuencia tal como la entrega el backend. */
export interface SecuenciaNota {
  naturaleza: NaturalezaNota;
  prefijo: string;
  longitud: number;
  parametrizada: boolean;
  ultimoUsado: number;
  siguiente: number;
  ejemplo: string;
  /** Nombre de quien hizo el último cambio (auditoría: solo nombre). */
  actualizadoPorNombre: string;
}

/** Valores editables del formulario (texto, como los entrega el input). */
export interface FormularioSecuencia {
  prefijo: string;
  longitud: string;
  continuarDesde: string;
}

/** Número impreso: prefijo, guion y consecutivo con ceros a la izquierda (nunca se recorta). */
export function formatearNumeroNota(prefijo: string, longitud: number, numero: number): string {
  return `${prefijo}-${String(numero).padStart(longitud > 0 ? longitud : 1, '0')}`;
}

/** Formulario inicial a partir de la secuencia guardada. */
export function formularioDesde(s: SecuenciaNota): FormularioSecuencia {
  return { prefijo: s.prefijo, longitud: String(s.longitud), continuarDesde: '' };
}

/**
 * Errores del formulario; vacío si es válido.
 * @param otroPrefijo Prefijo actual de la otra naturaleza (no pueden coincidir).
 */
export function validarSecuencia(form: FormularioSecuencia, ultimoUsado: number, otroPrefijo: string): string[] {
  const errores: string[] = [];
  const prefijo = form.prefijo.trim().toUpperCase();
  if (!/^[A-Z0-9]{1,10}$/.test(prefijo)) errores.push('El prefijo admite de 1 a 10 letras o números, sin espacios ni símbolos.');
  else if (prefijo === otroPrefijo.trim().toUpperCase()) errores.push('Crédito y débito deben tener prefijos distintos.');
  const longitud = Number(form.longitud);
  if (!/^\d+$/.test(form.longitud.trim()) || longitud < 1 || longitud > 12) errores.push('El ancho del número debe estar entre 1 y 12.');
  const desde = form.continuarDesde.trim();
  if (desde) {
    if (!/^\d{1,15}$/.test(desde) || Number(desde) < 1) errores.push('El número desde el que continúa debe ser un entero mayor que cero.');
    else if (Number(desde) <= ultimoUsado) errores.push(`Ya se usó hasta el ${ultimoUsado}: continúe desde ${ultimoUsado + 1} o un número mayor.`);
  }
  return errores;
}

/** Número que tomará la próxima nota con lo que hay en el formulario (o null si no se puede calcular). */
export function vistaPreviaSecuencia(form: FormularioSecuencia, ultimoUsado: number): string | null {
  const prefijo = form.prefijo.trim().toUpperCase();
  const longitud = Number(form.longitud);
  if (!prefijo || !Number.isInteger(longitud) || longitud < 1 || longitud > 12) return null;
  const desde = form.continuarDesde.trim();
  const siguiente = desde && /^\d{1,15}$/.test(desde) ? Number(desde) : ultimoUsado + 1;
  return formatearNumeroNota(prefijo, longitud, siguiente);
}

/** Cuerpo del PUT (solo los campos que admite el backend). */
export function cuerpoSecuencia(form: FormularioSecuencia): { prefijo: string; longitud: number; continuarDesde?: number } {
  const desde = form.continuarDesde.trim();
  return { prefijo: form.prefijo.trim().toUpperCase(), longitud: Number(form.longitud), ...(desde ? { continuarDesde: Number(desde) } : {}) };
}

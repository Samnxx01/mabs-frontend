/**
 * Traducción de errores y llaves de idempotencia del módulo de compras (devoluciones, notas, DIAN) — §12.1/§12.2.
 *
 * Los componentes nunca interpretan códigos: reciben un {@link ErrorCompras} con `mensaje` ya legible.
 * El cliente HTTP (`apiFetch`) lanza `Error('[status] msg')` con `status`, `codigo` y `errores` (ver api.ts).
 * Los mensajes del backend pueden venir como `CODIGO: texto`; aquí se separan y se traducen los códigos estables.
 * EN: Backend error-code translation and idempotency-key generation for the purchasing module.
 */
import { extractApiErrorMessage } from '@/app/utils/apiErrorMessage';

/** Error de dominio con mensaje legible para el usuario. */
export class ErrorCompras extends Error {
  /** Código estable del backend (`DIAN_NIT_RECEPTOR`, `CONFLICTO`...) o `''`. */
  readonly codigo: string;
  /** Status HTTP si el error vino de la API, 0 si fue de red/cancelación. */
  readonly status: number;
  /** Lista detallada (validaciones DIAN) con mensaje ya traducido. */
  readonly errores: Array<{ codigo: string; mensaje: string }>;
  /** True si la petición se canceló a propósito (no debe mostrarse al usuario). */
  readonly cancelado: boolean;

  constructor(mensaje: string, init: { codigo?: string; status?: number; errores?: Array<{ codigo: string; mensaje: string }>; cancelado?: boolean } = {}) {
    super(mensaje);
    this.name = 'ErrorCompras';
    this.codigo = init.codigo ?? '';
    this.status = init.status ?? 0;
    this.errores = init.errores ?? [];
    this.cancelado = Boolean(init.cancelado);
  }
}

/** Mensajes por código estable del backend (§9.5, §10 y reglas de §2). */
const MENSAJES_POR_CODIGO: Record<string, string> = {
  DIAN_NIT_RECEPTOR: 'El NIT del receptor del documento no coincide con el de su empresa.',
  DIAN_NIT_EMISOR: 'El NIT del emisor no coincide con el del proveedor seleccionado.',
  DIAN_CUDE_INVALIDO: 'El CUFE/CUDE del documento no es válido: no coincide con su contenido.',
  DIAN_FACTURA_REFERENCIA: 'La nota debe referenciar una factura registrada en el sistema.',
  DIAN_XML_INVALIDO: 'El archivo XML no es un documento electrónico válido.',
  DIAN_FIRMA_INVALIDA: 'La firma electrónica del documento no es válida.',
  DIAN_FIRMA_NO_DISPONIBLE: 'No se pudo verificar la firma del documento.',
  DIAN_TIPO_NO_ACEPTADO: 'Este tipo de documento no está aceptado por la configuración de recepción.',
  DIAN_TIPO_DOCUMENTO: 'El tipo de documento no corresponde al esperado.',
  DIAN_DOCUMENTO_ANTIGUO: 'El documento supera la antigüedad máxima permitida.',
  DIAN_ESTADO_RADIAN: 'El estado RADIAN de la factura no permite registrar esta nota.',
  DIAN_SIN_RESOLUCION: 'No hay una resolución de numeración configurada para este tipo de documento.',
  DIAN_RESOLUCION_NO_VIGENTE: 'La resolución de numeración no está vigente.',
  DIAN_NUMERO_FUERA_RANGO: 'El número está fuera del rango autorizado por la resolución.',
  DIAN_CONFIG_NIT_DV: 'El dígito de verificación no corresponde al NIT del emisor.',
  DIAN_CONFIG_SOLAPE: 'Los rangos de las resoluciones se solapan.',
  DIAN_CONFIG_RANGO: 'El rango de la resolución no es válido (desde debe ser menor o igual a hasta).',
  DIAN_CONFIG_VIGENCIA: 'Las fechas de vigencia no son válidas.',
  DIAN_CONFIG_TESTSETID: 'Para pasar a PRODUCCIÓN se requiere un TestSetId aprobado.',
  DIAN_CONFIG_CERTIFICADO: 'El certificado digital no es válido o está vencido.',
  DIAN_CONFIG_CAMPO: 'Hay un campo obligatorio de la configuración sin diligenciar.',
  DIAN_CONFIG_VALIDACION: 'La configuración DIAN no es válida.',
  DIAN_CONFIG_NO_ENCONTRADA: 'Aún no hay una configuración DIAN guardada.',
  DIAN_CERTIFICADO_NO_CONFIGURADO: 'No hay certificado digital configurado.',
  DIAN_SECRETO_ILEGIBLE: 'No se pudo leer un secreto guardado: vuelva a cargarlo.',
  DIAN_CONCEPTO_NO_EXISTE: 'El concepto de corrección no existe en el catálogo.',
  DIAN_CONCEPTO_INACTIVO: 'El concepto de corrección está inactivo.',
  DIAN_CONCEPTO_NATURALEZA: 'La naturaleza del concepto no corresponde a la nota (crédito/débito).',
  DATOS_INVALIDOS: 'Los datos enviados no son válidos.',
  NO_ENCONTRADO: 'El registro no existe o fue eliminado.',
  CONFLICTO: 'La operación entra en conflicto con el estado actual del documento.',
  NO_DISPONIBLE: 'La operación aún no está disponible.',
};

const MENSAJE_PERIODO = 'El periodo contable está cerrado: no se puede registrar esta operación.';
const MENSAJE_TRANSICION = 'La acción ya no está permitida para el estado actual del documento. Se actualizó la información.';
const PATRON_CODIGO = /^\s*([A-Z][A-Z0-9_]{2,}):\s*([\s\S]*)$/;

/** Separa `CODIGO: texto` de un mensaje. @returns código (o `''`) y texto restante. */
const separarCodigo = (texto: string): { codigo: string; mensaje: string } => {
  const m = PATRON_CODIGO.exec(texto);
  return m ? { codigo: m[1], mensaje: m[2].trim() } : { codigo: '', mensaje: texto.trim() };
};

/** Heurística para 409 de periodo cerrado o transición inválida cuando el backend no manda código estable. */
const mensaje409 = (texto: string): string | null => {
  const t = texto.toLowerCase();
  if (t.includes('periodo') && t.includes('cerrad')) return MENSAJE_PERIODO;
  if (t.includes('transici') || t.includes('no permitida') || t.includes('estado actual')) return MENSAJE_TRANSICION;
  return null;
};

/** Traduce un código + texto de backend a mensaje legible (respeta el texto del servidor si no hay traducción). */
const traducir = (codigo: string, texto: string, status: number): string => {
  if (codigo && MENSAJES_POR_CODIGO[codigo]) return MENSAJES_POR_CODIGO[codigo];
  if (status === 409) return mensaje409(texto) ?? (texto || MENSAJES_POR_CODIGO.CONFLICTO);
  return texto || 'Ocurrió un error inesperado.';
};

/**
 * Convierte cualquier error lanzado por `apiFetch` (o de red/cancelación) en un {@link ErrorCompras}.
 * @param error Error capturado.
 * @param porDefecto Mensaje si no hay información.
 * @returns Error de dominio con mensaje legible.
 */
export const traducirErrorCompras = (error: unknown, porDefecto = 'No se pudo completar la operación.'): ErrorCompras => {
  if (error instanceof ErrorCompras) return error;
  const e = error as { name?: string; status?: number; codigo?: string; errores?: Array<{ codigo?: string; mensaje?: string }> } | null;
  if (e?.name === 'AbortError' || e?.name === 'CanceledError' || e?.name === 'CancelledError') {
    return new ErrorCompras('Solicitud cancelada.', { cancelado: true });
  }
  const status = Number(e?.status ?? 0);
  const textoPlano = extractApiErrorMessage(error, porDefecto);
  const { codigo: deMensaje, mensaje } = separarCodigo(textoPlano);
  const codigoApi = String(e?.codigo ?? '');
  const generico = ['CONFLICTO', 'DATOS_INVALIDOS', 'NO_ENCONTRADO', 'ERROR_INTERNO'].includes(codigoApi);
  // Un código específico (DIAN_*) gana a los genéricos por status; si el backend solo lo puso en el mensaje, se extrae de ahí.
  const codigo = (!generico && codigoApi) || deMensaje || codigoApi;
  const errores = (Array.isArray(e?.errores) ? e.errores : []).map((x) => {
    const sep = separarCodigo(String(x?.mensaje ?? ''));
    const cod = String(x?.codigo ?? sep.codigo ?? '');
    return { codigo: cod, mensaje: traducir(cod, sep.mensaje, status) };
  });
  return new ErrorCompras(traducir(codigo, mensaje, status), { codigo, status, errores });
};

/**
 * Convierte la lista `errores[]` de una respuesta 2xx (nota inconsistente) en mensajes legibles.
 * @param errores Lista del backend.
 * @returns Lista traducida.
 */
export const traducirListaErrores = (errores: unknown): Array<{ codigo: string; mensaje: string }> => (
  (Array.isArray(errores) ? errores : []).map((x: { codigo?: string; mensaje?: string }) => {
    const sep = separarCodigo(String(x?.mensaje ?? ''));
    const codigo = String(x?.codigo ?? sep.codigo ?? '');
    return { codigo, mensaje: traducir(codigo, sep.mensaje, 0) };
  })
);

/** Aviso de 409 de transición/periodo: el store debe refrescar el documento. */
export const esConflictoDeEstado = (error: ErrorCompras): boolean => error.status === 409;

/**
 * Genera una llave de idempotencia por intento de acción contable (§12.2). Se crea UNA vez por acción iniciada y
 * se reutiliza en el reintento del mismo intento: un doble clic o reenvío no duplica el efecto en el servidor.
 * @returns UUID v4 (o equivalente si `crypto.randomUUID` no existe).
 */
export const nuevaIdempotencyKey = (): string => {
  const c = (globalThis as { crypto?: { randomUUID?: () => string; getRandomValues?: (a: Uint8Array) => Uint8Array } }).crypto;
  if (c?.randomUUID) return c.randomUUID();
  const bytes = new Uint8Array(16);
  if (c?.getRandomValues) c.getRandomValues(bytes); else for (let i = 0; i < 16; i += 1) bytes[i] = Math.floor(Math.random() * 256);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
};

const llavesPendientes = new Map<string, string>();
const accionesEnVuelo = new Map<string, Promise<unknown>>();

/**
 * Ejecuta una acción contable (despachar, aplicar nota, guardar config DIAN) con idempotencia (§12.2):
 *  - Un segundo disparo de la misma acción mientras la primera vuela devuelve la MISMA promesa (doble clic).
 *  - La llave se genera aquí y se conserva si la respuesta no llegó (error de red/timeout, status 0), de modo que
 *    el reintento del usuario reenvíe la misma llave y el servidor no duplique el efecto. Con respuesta definitiva
 *    (éxito o error HTTP) la llave se libera.
 * @param clave Identifica la acción (`despachar:<id>`).
 * @param ejecutar Función que recibe la llave y llama a la API.
 * @returns Resultado de la acción.
 */
export const ejecutarAccionContable = <T>(clave: string, ejecutar: (idempotencyKey: string) => Promise<T>): Promise<T> => {
  const enVuelo = accionesEnVuelo.get(clave);
  if (enVuelo) return enVuelo as Promise<T>;
  const llave = llavesPendientes.get(clave) ?? nuevaIdempotencyKey();
  llavesPendientes.set(clave, llave);
  const promesa = ejecutar(llave)
    .then((r) => { llavesPendientes.delete(clave); return r; })
    .catch((error: unknown) => {
      const traducido = traducirErrorCompras(error);
      if (traducido.status > 0) llavesPendientes.delete(clave);
      throw traducido;
    })
    .finally(() => { accionesEnVuelo.delete(clave); });
  accionesEnVuelo.set(clave, promesa);
  return promesa;
};

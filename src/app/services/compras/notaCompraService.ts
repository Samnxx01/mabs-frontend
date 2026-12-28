/**
 * Service de notas crédito/débito de compras — §9.6 y §12.3 (pantallas 2 y 4) del diseño
 * (`/api/inventario/compras/notas` y `/config/conceptos`).
 *
 * Capa services: llamadas HTTP por `apiFetch`, mapeo de DTO a modelo de vista, resumen por factura y traducción de
 * errores. La acción `aplicar` es contable: llave de idempotencia generada aquí y sin optimismo.
 * EN: Purchase credit/debit note service (list, import XML, adjustment note, actions, concepts).
 */
import { modoPorBanderas, type ModoNotaAjuste } from '@/app/utils/compras/notaAjuste';
import { apiFetch } from '@/app/services/api';
import { adminEntityId, adminEntityIdForPath } from '@/app/utils/adminEntityId';
import { leerProp } from '@/app/services/comun/objetoAbierto';
import type { CampoCatalogo, FilaCatalogo } from './catalogosDevolucionService';
import { armarQuery, etiquetaDeCodigo, formatearFecha, formatearFechaHora, formatearMoneda, slugAccion } from './comprasFormato';
import { mapearTransicion, type TransicionVista } from './devolucionCompraService';
import { ejecutarAccionContable, traducirErrorCompras, traducirListaErrores } from './erroresComprasService';

const BASE = '/api/inventario/compras/notas';
const MODULO = 'Notas de compra';
const DOMINIO_NOTA = 'NOTA_COMPRA';

/** Filtros de la lista (servidor). */
export interface NotaFiltros {
  naturaleza?: 'CREDITO' | 'DEBITO' | '';
  conceptoCodigo?: string;
  proveedorId?: string;
  estadoCodigo?: string;
  facturaProveedorId?: string;
  emisor?: 'PROVEEDOR' | 'EMPRESA' | '';
  desde?: string;
  hasta?: string;
  page?: number;
  limit?: number;
}

/** Nota mapeada para la UI. */
export interface NotaVista {
  id: string;
  numero: string;
  naturaleza: 'CREDITO' | 'DEBITO';
  emisor: string;
  conceptoCodigo: string;
  estadoCodigo: string;
  proveedorId: string;
  facturaProveedorId: string;
  ordenCompraId: string;
  fechaTexto: string;
  cude: string;
  subtotalTexto: string;
  impuestosTexto: string;
  totalTexto: string;
  inconsistente: boolean;
  mensajesValidacion: Array<{ codigo: string; mensaje: string }>;
  items: Array<{ clave: string; sku: string; cantidad: number; diferenciaTexto: string }>;
  /** Nombre del archivo de soporte, o `''`. */
  soporteNombre: string;
  /** `usuario`: nombre de quien ejecutó la acción (auditoría: solo nombre). */
  historial: Array<{ clave: string; estadoNuevo: string; accionTexto: string; fechaTexto: string; comentario: string; usuario: string }>;
}

/** Página de notas. `hayMas` se deduce de que la página vino llena; el `total` que devuelve el backend no se usa. */
export interface PaginaNotas {
  items: NotaVista[];
  page: number;
  limit: number;
  hayMas: boolean;
}

/** Resultado de importar un XML: la nota creada y si quedó INCONSISTENTE (con sus errores traducidos). */
export interface ResultadoImportacion {
  nota: NotaVista;
  inconsistente: boolean;
  errores: Array<{ codigo: string; mensaje: string }>;
}

/** Resumen de compra por factura (valor original, notas vigentes y saldo neto). */
export interface ResumenFactura {
  valorOriginalTexto: string;
  creditosTexto: string;
  debitosTexto: string;
  saldoNetoTexto: string;
  saldoNeto: number;
  notas: NotaVista[];
}

/** Datos de la nota de ajuste a documento soporte (emisor EMPRESA). */
export interface CrearNotaAjusteInput {
  ordenCompraId: string;
  conceptoId?: string;
  conceptoCodigo?: string;
  valorGlobal?: number;
  items?: Array<{ sku: string; cantidad: number; valorUnitarioNuevo?: number; recepcionItemIndex?: number }>;
  devolucionCompraId?: string;
  /** Archivo de soporte; si viene, la petición se envía como multipart. */
  soporte?: File | null;
  impuestoPorcentaje?: number;
  retencionPorcentaje?: number;
  fechaEmision?: string;
}

/**
 * Códigos DIAN de concepto de corrección (Anexo Técnico v1.9). El mismo número significa cosas distintas según la naturaleza,
 * por eso la etiqueta muestra ambos significados; el backend valida la pareja naturaleza + código.
 * EN: DIAN correction concept codes; label shows the credit and debit meaning of each number.
 */
export const OPCIONES_CONCEPTO_DIAN: Array<{ valor: string; etiqueta: string }> = [
  { valor: '1', etiqueta: '1 · Crédito: devolución parcial / Débito: intereses' },
  { valor: '2', etiqueta: '2 · Crédito: anulación de factura / Débito: gastos por cobrar' },
  { valor: '3', etiqueta: '3 · Crédito: rebaja o descuento / Débito: cambio del valor' },
  { valor: '4', etiqueta: '4 · Crédito: ajuste de precio / Débito: otros' },
  { valor: '5', etiqueta: '5 · Crédito: otros (no válido en débito)' },
];

/** Formularios de concepto (pantalla 4, §9.3): mismo formato que los catálogos de devolución. */
export const CAMPOS_CONCEPTO_NOTA: CampoCatalogo[] = [
  { nombre: 'codigo', etiqueta: 'Código', tipo: 'texto', requerido: true },
  { nombre: 'nombre', etiqueta: 'Nombre', tipo: 'texto', requerido: true },
  { nombre: 'descripcion', etiqueta: 'Descripción', tipo: 'texto' },
  { nombre: 'naturaleza', etiqueta: 'Naturaleza', tipo: 'texto', requerido: true, opciones: [{ valor: 'CREDITO', etiqueta: 'Crédito' }, { valor: 'DEBITO', etiqueta: 'Débito' }] },
  {
    nombre: 'conceptoDianCodigo', etiqueta: 'Código de concepto DIAN', tipo: 'texto', requerido: true,
    ayuda: 'Anexo técnico DIAN v1.9: crédito 1-5 (tabla 13.2.1), débito 1-4 (tabla 13.2.2). El 5 solo existe para crédito.',
    opciones: OPCIONES_CONCEPTO_DIAN,
  },
  { nombre: 'afectaCantidad', etiqueta: 'Afecta cantidad (kardex)', tipo: 'booleano' },
  { nombre: 'afectaCosto', etiqueta: 'Afecta costo', tipo: 'booleano' },
  { nombre: 'afectaImpuestos', etiqueta: 'Afecta impuestos', tipo: 'booleano' },
  { nombre: 'generaComprobanteContable', etiqueta: 'Genera comprobante contable', tipo: 'booleano' },
  { nombre: 'requiereAprobacion', etiqueta: 'Requiere aprobación', tipo: 'booleano' },
  { nombre: 'requiereSoporte', etiqueta: 'Requiere soporte', tipo: 'booleano' },
  { nombre: 'requiereDevolucionCompra', etiqueta: 'Requiere devolución de compra', tipo: 'booleano' },
  { nombre: 'permiteSinItems', etiqueta: 'Permite valor global (sin ítems)', tipo: 'booleano' },
  { nombre: 'topePorcentajeSobreFactura', etiqueta: 'Tope sobre la factura (%)', tipo: 'numero' },
];

/** Columnas de la tabla de conceptos. */
export const COLUMNAS_CONCEPTO_NOTA = [
  { campo: 'codigo', etiqueta: 'Código' }, { campo: 'nombre', etiqueta: 'Nombre' }, { campo: 'naturaleza', etiqueta: 'Naturaleza' },
  { campo: 'afectaCantidad', etiqueta: 'Cantidad', tipo: 'booleano' as const }, { campo: 'afectaCosto', etiqueta: 'Costo', tipo: 'booleano' as const },
  { campo: 'activo', etiqueta: 'Activo', tipo: 'booleano' as const },
];

const num = (v: unknown): number => (Number.isFinite(Number(v)) ? Number(v) : 0);

/** Nota crédito/débito tal como la entrega la API (campos opcionales; se normalizan al mapear). */
export interface NotaDto {
  numero?: unknown;
  naturaleza?: unknown;
  emisor?: unknown;
  conceptoCodigo?: unknown;
  estadoCodigo?: unknown;
  proveedorId?: unknown;
  facturaProveedorId?: unknown;
  ordenCompraId?: unknown;
  fechaEmision?: unknown;
  cude?: unknown;
  totales?: { subtotal?: unknown; impuestos?: unknown; total?: unknown } | null;
  validacion?: { estado?: unknown; mensajes?: string[] } | null;
  items?: Array<{ sku?: unknown; cantidad?: unknown; diferencia?: unknown }>;
  soporteAdjuntos?: unknown[];
  historialEstados?: Array<{ estadoNuevo?: unknown; accion?: unknown; fecha?: unknown; comentario?: unknown; usuarioNombre?: unknown }>;
}

/** Mapea una nota del backend a su vista. @param d DTO crudo. */
export const mapearNota = (d: NotaDto | null | undefined): NotaVista => ({
  id: adminEntityId(d),
  numero: String(d?.numero ?? ''),
  naturaleza: d?.naturaleza === 'DEBITO' ? 'DEBITO' : 'CREDITO',
  emisor: String(d?.emisor ?? ''),
  conceptoCodigo: String(d?.conceptoCodigo ?? ''),
  estadoCodigo: String(d?.estadoCodigo ?? ''),
  proveedorId: adminEntityId(d?.proveedorId),
  facturaProveedorId: adminEntityId(d?.facturaProveedorId),
  ordenCompraId: adminEntityId(d?.ordenCompraId),
  fechaTexto: formatearFecha(d?.fechaEmision),
  cude: String(d?.cude ?? ''),
  subtotalTexto: formatearMoneda(d?.totales?.subtotal),
  impuestosTexto: formatearMoneda(d?.totales?.impuestos),
  totalTexto: formatearMoneda(d?.totales?.total),
  inconsistente: d?.validacion?.estado === 'INCONSISTENTE',
  soporteNombre: String(d?.soporteAdjuntos?.[0] ?? ''),
  mensajesValidacion: traducirListaErrores((Array.isArray(d?.validacion?.mensajes) ? d.validacion.mensajes : []).map((m: string) => ({ mensaje: m }))),
  items: (Array.isArray(d?.items) ? d.items : []).map((i, n: number) => ({
    clave: `${n}-${i?.sku ?? ''}`, sku: String(i?.sku ?? ''), cantidad: num(i?.cantidad), diferenciaTexto: formatearMoneda(i?.diferencia),
  })),
  historial: (Array.isArray(d?.historialEstados) ? d.historialEstados : []).map((h, n: number) => ({
    clave: `${n}-${h?.estadoNuevo ?? ''}`, estadoNuevo: String(h?.estadoNuevo ?? ''), accionTexto: etiquetaDeCodigo(String(h?.accion ?? '')),
    fechaTexto: formatearFechaHora(h?.fecha), comentario: String(h?.comentario ?? ''), usuario: String(h?.usuarioNombre ?? ''),
  })),
});

/**
 * Lista notas con filtros y paginación en el servidor.
 * Endpoint: GET /api/inventario/compras/notas — `{ ok, total, page, limit, data }`.
 * Errores: ErrorCompras (erroresComprasService). Caché: la pone el hook. Hook que la usa: useNotasCompra.
 * @param filtros Filtros. @param signal Cancelación.
 */
export async function listarNotas(filtros: NotaFiltros = {}, signal?: AbortSignal): Promise<PaginaNotas> {
  try {
    const resp = await apiFetch(`${BASE}${armarQuery({ ...filtros })}`, { method: 'GET', signal, modulo: MODULO });
    const items = (Array.isArray(resp?.data) ? resp.data : []).map(mapearNota);
    const limit = filtros.limit || 20;
    return { items, page: filtros.page || 1, limit, hayMas: items.length >= limit };
  } catch (error) {
    throw traducirErrorCompras(error, 'No se pudo cargar la lista de notas.');
  }
}

/**
 * Detalle de una nota.
 * Endpoint: GET /api/inventario/compras/notas/{id} — `{ ok, data, transicionesPermitidas }`; aquí solo se usa `data`.
 * Errores: ErrorCompras (erroresComprasService). Hook que la usa: useNotaCompra (por obtenerDetalleNota).
 * @param id Id público.
 */
export async function obtenerNota(id: string, signal?: AbortSignal): Promise<NotaVista> {
  try {
    const resp = await apiFetch(`${BASE}/${adminEntityIdForPath(id)}`, { method: 'GET', signal, modulo: MODULO });
    return mapearNota(resp?.data);
  } catch (error) {
    throw traducirErrorCompras(error, 'No se pudo cargar la nota.');
  }
}

/**
 * Transiciones permitidas para una nota en un estado (los botones salen de aquí, no de `if` por estado).
 * Se consultan al catálogo de transiciones del dominio NOTA_COMPRA, aunque el detalle de la nota también devuelve `transicionesPermitidas`
 * (allí sin aprobar/aplicar para notas inconsistentes; ese filtro no se aplica aquí).
 * Endpoint: GET /api/inventario/compras/devoluciones/config/transiciones/permitidas — `{ ok, data }`.
 * @param estadoCodigo Estado actual de la nota.
 */
export async function transicionesPermitidasNota(estadoCodigo: string, signal?: AbortSignal): Promise<TransicionVista[]> {
  try {
    const resp = await apiFetch(`/api/inventario/compras/devoluciones/config/transiciones/permitidas${armarQuery({ estadoCodigo, dominio: DOMINIO_NOTA })}`, { method: 'GET', signal, modulo: MODULO });
    return (Array.isArray(resp?.data) ? resp.data : []).map(mapearTransicion);
  } catch (error) {
    throw traducirErrorCompras(error, 'No se pudieron cargar las acciones de la nota.');
  }
}

/** Detalle de nota con sus acciones permitidas (los botones salen de `transiciones`). */
export interface DetalleNota {
  nota: NotaVista;
  transiciones: TransicionVista[];
}

/**
 * Detalle + transiciones permitidas en una sola operación de carga (una clave de caché): dos peticiones en cascada.
 * Hooks que la usan: useNotaCompra y el prefetch de useNotasCompra.
 * @param id Id público de la nota.
 */
export async function obtenerDetalleNota(id: string, signal?: AbortSignal): Promise<DetalleNota> {
  const nota = await obtenerNota(id, signal);
  const transiciones = await transicionesPermitidasNota(nota.estadoCodigo, signal);
  return { nota, transiciones };
}

/**
 * Importa el XML de una nota del proveedor. Si queda INCONSISTENTE responde 201 con `errores[]`: se traducen aquí.
 * Endpoint: POST /api/inventario/compras/notas/importar-xml — 201 `{ ok, inconsistente, errores, data }`. Envía Idempotency-Key; no envía `items`.
 * Errores: ErrorCompras (erroresComprasService). Sin caché. Hook que la usa: useImportarXmlNota.
 * @param datos XML y datos opcionales (factura, concepto, devolución origen).
 */
export function importarXmlNota(datos: { xml: string; facturaProveedorId?: string; conceptoId?: string; conceptoCodigo?: string; devolucionCompraId?: string }): Promise<ResultadoImportacion> {
  // Contable: registra la nota; la llave evita duplicarla con doble clic. Se ata al contenido del XML.
  const huella = `${datos.xml.length}:${datos.xml.slice(0, 64)}:${datos.xml.slice(-64)}`;
  return ejecutarAccionContable(`nota-compra:importar:${huella}`, async (idempotencyKey) => {
    const resp = await apiFetch(`${BASE}/importar-xml`, { method: 'POST', body: datos, headers: { 'Idempotency-Key': idempotencyKey }, modulo: MODULO });
    return { nota: mapearNota(resp?.data), inconsistente: Boolean(resp?.inconsistente), errores: traducirListaErrores(resp?.errores) };
  });
}

/**
 * Crea una nota de ajuste a documento soporte (emisor EMPRESA). Exige `ordenCompraId`.
 * Endpoint: POST /api/inventario/compras/notas — 201 `{ ok, data }`. Envía Idempotency-Key.
 * Errores: ErrorCompras (erroresComprasService). Sin caché. Hook que la usa: useNotaAjuste.
 * @param datos Payload de creación.
 */
const cuerpoNotaAjuste = ({ soporte, ...datos }: CrearNotaAjusteInput): FormData | Omit<CrearNotaAjusteInput, 'soporte'> => {
  if (!soporte) return datos;
  const cuerpo = new FormData();
  Object.entries(datos).forEach(([campo, valor]) => {
    if (valor !== undefined) cuerpo.append(campo, campo === 'items' ? JSON.stringify(valor) : String(valor));
  });
  cuerpo.append('soporte', soporte);
  return cuerpo;
};

export function crearNotaAjuste(datos: CrearNotaAjusteInput): Promise<NotaVista> {
  return ejecutarAccionContable(`nota-compra:ajuste:${datos.ordenCompraId}:${datos.conceptoId ?? datos.conceptoCodigo ?? ''}:${datos.valorGlobal ?? ''}:${datos.devolucionCompraId ?? ''}:${JSON.stringify(datos.items ?? [])}`, async (idempotencyKey) => {
    const resp = await apiFetch(BASE, { method: 'POST', body: cuerpoNotaAjuste(datos), headers: { 'Idempotency-Key': idempotencyKey }, modulo: MODULO });
    return mapearNota(resp?.data);
  });
}

/**
 * Ejecuta una acción del flujo de la nota (`enviar`, `aprobar`, `rechazar`, `aplicar`). SIN optimismo; `aplicar` es contable.
 * Endpoint: POST /api/inventario/compras/notas/{id}/acciones/{accion} — `{ ok, data }`. Envía Idempotency-Key.
 * Errores: ErrorCompras (erroresComprasService). Sin caché. Hook que la usa: useNotaCompra.
 * @param params Id público y código/slug de la acción.
 */
export function ejecutarAccionNota(params: { id: string; accion: string }): Promise<NotaVista> {
  const slug = slugAccion(params.accion);
  const id = adminEntityId(params.id);
  return ejecutarAccionContable(`nota-compra:${id}:${slug}`, async (idempotencyKey) => {
    const resp = await apiFetch(`${BASE}/${adminEntityIdForPath(id)}/acciones/${encodeURIComponent(slug)}`, {
      method: 'POST', body: {}, headers: { 'Idempotency-Key': idempotencyKey }, modulo: MODULO,
    });
    return mapearNota(resp?.data);
  });
}

/**
 * Resumen por factura: valor original, notas aplicadas y saldo neto.
 * Endpoint: GET /api/inventario/compras/notas/facturas/{facturaProveedorId}/resumen — `{ ok, data: { valorOriginal, creditos, debitos, saldoNeto, notas } }`.
 * Errores: ErrorCompras (erroresComprasService). Caché: la pone el hook. Hook que la usa: useResumenFactura.
 * @param facturaProveedorId Id público de la factura.
 */
export async function obtenerResumenFactura(facturaProveedorId: string, signal?: AbortSignal): Promise<ResumenFactura> {
  try {
    const resp = await apiFetch(`${BASE}/facturas/${adminEntityIdForPath(facturaProveedorId)}/resumen`, { method: 'GET', signal, modulo: MODULO });
    const d = resp?.data ?? {};
    return {
      valorOriginalTexto: formatearMoneda(d.valorOriginal), creditosTexto: formatearMoneda(d.creditos), debitosTexto: formatearMoneda(d.debitos),
      saldoNetoTexto: formatearMoneda(d.saldoNeto), saldoNeto: num(d.saldoNeto), notas: (Array.isArray(d.notas) ? d.notas : []).map(mapearNota),
    };
  } catch (error) {
    throw traducirErrorCompras(error, 'No se pudo cargar el resumen de la factura.');
  }
}

/**
 * Arma las opciones del selector de concepto para un emisor: solo activos que admiten ese emisor, crédito primero,
 * con la naturaleza visible en la etiqueta para no confundir una nota crédito con una débito. Función pura.
 * EN: Builds concept select options for an issuer (active, issuer allowed, credit first, nature in the label).
 * @param filas Conceptos tal como los entrega `listarConceptos`.
 * @param emisor `EMPRESA` (nota de ajuste a documento soporte) o `PROVEEDOR` (XML importado).
 */
export function opcionesConceptoNota(filas: FilaCatalogo[], emisor: 'EMPRESA' | 'PROVEEDOR'): Array<{ valor: string; etiqueta: string }> {
  const admite = (f: FilaCatalogo): boolean => {
    const emisores = f.datos.emisoresPermitidos;
    return !Array.isArray(emisores) || emisores.length === 0 || emisores.includes(emisor);
  };
  const orden = (n: unknown): number => (n === 'CREDITO' ? 0 : 1);
  return filas
    .filter((f) => f.activo && admite(f))
    .sort((a, b) => orden(a.datos.naturaleza) - orden(b.datos.naturaleza) || String(a.datos.codigo ?? '').localeCompare(String(b.datos.codigo ?? '')))
    .map((f) => ({
      valor: String(f.datos.codigo ?? ''),
      etiqueta: `${f.datos.naturaleza === 'DEBITO' ? 'Débito' : 'Crédito'} · ${String(f.datos.codigo ?? '')} · ${String(f.datos.nombre ?? '')}`,
    }));
}

/** Cómo se arma el valor de una nota de ajuste según las banderas de su concepto (ver `utils/compras/notaAjuste`). */
export const modoNotaAjuste = (concepto: FilaCatalogo | undefined): ModoNotaAjuste => modoPorBanderas(concepto?.datos);

/**
 * Descarga el archivo de soporte de una nota.
 * Endpoint: GET /api/inventario/compras/notas/{id}/soporte — binario. Errores: ErrorCompras. Sin caché. Hook: useNotaCompra.
 */
export async function descargarSoporteNota(id: string): Promise<Blob> {
  try {
    const response = await apiFetch<Response>(`${BASE}/${adminEntityIdForPath(id)}/soporte`, { method: 'GET', responseType: 'raw', modulo: MODULO });
    return await response.blob();
  } catch (error) {
    throw traducirErrorCompras(error, 'No se pudo abrir el soporte de la nota.');
  }
}

/**
 * Carga los conceptos predeterminados de notas crédito y débito (semilla idempotente: crea lo que falta, no pisa ediciones).
 * Endpoint: POST /api/inventario/compras/notas/config/conceptos/semilla — `{ ok, data: { dian, conceptos, totalPredeterminados } }`.
 * Errores: ErrorCompras. Invalida la caché quien llama (hook useCargarPredeterminadosCompras).
 */
export function cargarConceptosPredeterminados(): Promise<{ creados: number; existentes: number }> {
  return ejecutarAccionContable('notas-compra:conceptos:semilla', async (idempotencyKey) => {
    const resp = await apiFetch(`${BASE}/config/conceptos/semilla`, { method: 'POST', body: {}, headers: { 'Idempotency-Key': idempotencyKey }, modulo: MODULO });
    const c = leerProp(leerProp(resp, 'data'), 'conceptos');
    return { creados: Number(leerProp(c, 'creados')) || 0, existentes: Number(leerProp(c, 'existentes')) || 0 };
  });
}

/**
 * Lista conceptos de nota (catálogo §9.3).
 * Endpoint: GET /api/inventario/compras/notas/config/conceptos — `{ ok, total, data }`.
 * Errores: ErrorCompras (erroresComprasService). Caché: la pone el hook. Hook que la usa: useConceptosNotaActivos y useCatalogoCrud.
 * @param filtros Naturaleza opcional.
 */
export async function listarConceptos(filtros: { naturaleza?: string } = {}, signal?: AbortSignal): Promise<FilaCatalogo[]> {
  try {
    const resp = await apiFetch(`${BASE}/config/conceptos${armarQuery({ ...filtros })}`, { method: 'GET', signal, modulo: MODULO });
    return (Array.isArray(resp?.data) ? resp.data : []).map((d: unknown) => ({ id: adminEntityId(d), activo: leerProp(d, 'activo') !== false, datos: (d ?? {}) as FilaCatalogo['datos'] }));
  } catch (error) {
    throw traducirErrorCompras(error, 'No se pudieron cargar los conceptos.');
  }
}

/**
 * Crea o actualiza un concepto (usa las variantes con `:id`). Los conceptos no se eliminan: se desactivan.
 * @param id Id público; `null` para crear.
 * Endpoint: POST /api/inventario/compras/notas/config/conceptos (201) o PUT /api/inventario/compras/notas/config/conceptos/{id} — `{ ok, data }`.
 * Errores: ErrorCompras (erroresComprasService). Sin caché. Hook que la usa: useCatalogoCrud.
 * @param valores Valores del formulario.
 */
export async function guardarConcepto(id: string | null, valores: Record<string, unknown>): Promise<FilaCatalogo> {
  try {
    const payload: Record<string, unknown> = { ...valores };
    CAMPOS_CONCEPTO_NOTA.filter((c) => c.tipo === 'numero').forEach((c) => {
      payload[c.nombre] = valores[c.nombre] === '' || valores[c.nombre] == null ? null : Number(valores[c.nombre]);
    });
    const resp = await apiFetch(id ? `${BASE}/config/conceptos/${adminEntityIdForPath(id)}` : `${BASE}/config/conceptos`, { method: id ? 'PUT' : 'POST', body: payload, modulo: MODULO });
    const d = resp?.data ?? {};
    return { id: adminEntityId(d), activo: d?.activo !== false, datos: d };
  } catch (error) {
    throw traducirErrorCompras(error, 'No se pudo guardar el concepto.');
  }
}

/**
 * Activa/desactiva un concepto (reversible: el hook puede aplicarlo de forma optimista).
 * Endpoint: PATCH /api/inventario/compras/notas/config/conceptos/{id} — `{ ok, data }`.
 * Errores: ErrorCompras (erroresComprasService). Sin caché. Hook que la usa: useCatalogoCrud.
 */
export async function cambiarActivoConcepto(id: string, activo: boolean): Promise<FilaCatalogo> {
  try {
    const resp = await apiFetch(`${BASE}/config/conceptos/${adminEntityIdForPath(id)}`, { method: 'PATCH', body: { activo }, modulo: MODULO });
    const d = resp?.data ?? {};
    return { id: adminEntityId(d), activo: d?.activo !== false, datos: d };
  } catch (error) {
    throw traducirErrorCompras(error, 'No se pudo cambiar el estado del concepto.');
  }
}

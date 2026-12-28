/**
 * Service de devolución de compras a proveedor — §5 y §12 del diseño (`/api/inventario/compras/devoluciones`).
 *
 * Responsabilidades (capa services): llamar al cliente HTTP único (`apiFetch`), mapear DTO -> modelo de vista,
 * cálculos de presentación (totales, disponible) y traducir errores. Sin React, sin estado global.
 * Las acciones contables (despachar, registrar NC, cerrar, anular...) van por {@link ejecutarAccionContable}:
 * llave de idempotencia generada aquí, sin optimismo.
 * EN: Supplier purchase-return service: HTTP calls, DTO mapping, presentation math and error translation.
 */
import { apiFetch } from '@/app/services/api';
import { adminEntityId, adminEntityIdForPath } from '@/app/utils/adminEntityId';
import { armarQuery, etiquetaDeCodigo, formatearCantidad, formatearFechaHora, formatearMoneda, slugAccion } from './comprasFormato';
import { ejecutarAccionContable, traducirErrorCompras } from './erroresComprasService';

const BASE = '/api/inventario/compras/devoluciones';
const MODULO = 'Devolución de compras';

/** Filtros de la lista; se aplican en el servidor (paginación incluida). */
export interface DevolucionFiltros {
  estadoCodigo?: string;
  proveedorId?: string;
  recepcionId?: string;
  numero?: string;
  desde?: string;
  hasta?: string;
  page?: number;
  limit?: number;
}

/** Línea de una devolución lista para pintar. */
export interface ItemDevolucionVista {
  clave: string;
  recepcionItemIndex: number;
  sku: string;
  bodega: string;
  cantidad: number;
  cantidadTexto: string;
  costoUnitarioTexto: string;
  subtotalTexto: string;
}

/** Evento de la línea de tiempo (`historialEstados`). */
export interface EventoHistorialVista {
  clave: string;
  desde: string;
  hacia: string;
  accionTexto: string;
  fechaTexto: string;
  ip: string;
  /** Nombre de quien ejecutó la acción (auditoría: solo nombre). */
  usuario: string;
}

/** Evidencia adjunta (referencia; el archivo se descarga aparte). */
export interface EvidenciaDevolucionVista {
  id: string;
  nombre: string;
  mimetype: string;
  esPdf: boolean;
  tamanoTexto: string;
  fechaTexto: string;
  /** Nombre de quien cargó la evidencia (auditoría: solo nombre). */
  cargadoPor: string;
}

/** Devolución mapeada para la UI. `id` es el id público (`iud`). */
export interface DevolucionVista {
  id: string;
  numero: string;
  estadoCodigo: string;
  proveedorId: string;
  recepcionId: string;
  tipoDevolucionId: string;
  motivoId: string;
  bodegaSalida: string;
  moneda: string;
  observacion: string;
  rmaNumero: string;
  bloqueada: boolean;
  subtotalTexto: string;
  impuestosTexto: string;
  totalTexto: string;
  total: number;
  creadaTexto: string;
  items: ItemDevolucionVista[];
  historial: EventoHistorialVista[];
  notasCompraIds: string[];
  conciliacion: { totalNotasTexto: string; diferenciaTexto: string; conciliada: boolean };
  comprobanteTexto: string;
  evidencias: EvidenciaDevolucionVista[];
}

/**
 * Transición permitida (lo que pinta los botones). Todo el comportamiento sale de los flags del catálogo (§3.1);
 * el componente no conoce estados ni acciones concretas.
 */
export interface TransicionVista {
  accion: string;
  slug: string;
  etiqueta: string;
  estadoDestinoCodigo: string;
  /** Mueve inventario/contabilidad: la UI exige confirmación y bloquea hasta la respuesta (sin optimismo). */
  contable: boolean;
  /** Estado terminal o con reversa: la UI la muestra como acción destructiva. */
  destructiva: boolean;
  requiereAprobacion: boolean;
  requiereNotaCredito: boolean;
}

/** Resultado de listar con paginación del servidor. */
export interface PaginaDevoluciones {
  items: DevolucionVista[];
  total: number;
  page: number;
  limit: number;
  paginas: number;
}

/** Detalle + transiciones permitidas del estado y rol actuales. */
export interface DetalleDevolucion {
  devolucion: DevolucionVista;
  transiciones: TransicionVista[];
}

/** Línea devolvible de una recepción (precarga del formulario de creación). */
export interface DisponibleItemVista {
  recepcionItemIndex: number;
  sku: string;
  recibida: number;
  devuelta: number;
  disponible: number;
  costoUnitario: number;
  disponibleTexto: string;
  costoUnitarioTexto: string;
  /** Saldo actual del kardex (SKU + bodega); `null` si la API no puede determinarlo. */
  existencia: number | null;
  existenciaTexto: string;
  bodega: string;
}

/** Línea elegida por el usuario al crear: cantidad pedida por índice de recepción. */
export interface SeleccionItem {
  recepcionItemIndex: number;
  cantidad: number;
}

/** Datos del formulario de creación. */
export interface CrearDevolucionInput {
  tipoDevolucionId: string;
  motivoId: string;
  recepcionId: string;
  items: SeleccionItem[];
  observacion?: string;
  bodegaSalida?: string;
}

const num = (v: unknown): number => (Number.isFinite(Number(v)) ? Number(v) : 0);

/** Línea de una devolución tal como la entrega la API (campos opcionales; se normalizan al mapear). */
export interface ItemDevolucionDto {
  recepcionItemIndex?: unknown;
  sku?: unknown;
  bodega?: unknown;
  cantidad?: unknown;
  costoUnitario?: unknown;
  subtotal?: unknown;
}

/** Entrada del historial de estados de una devolución tal como la entrega la API. */
export interface HistorialEstadoDto {
  desde?: unknown;
  hacia?: unknown;
  accion?: unknown;
  fecha?: unknown;
  ip?: unknown;
  usuarioNombre?: unknown;
}

/** Devolución a proveedor tal como la entrega la API (campos opcionales; se normalizan al mapear). */
export interface DevolucionDto {
  numero?: unknown;
  estadoCodigo?: unknown;
  proveedorId?: unknown;
  recepcionId?: unknown;
  tipoDevolucionId?: unknown;
  motivoId?: unknown;
  bodegaSalida?: unknown;
  moneda?: unknown;
  observacion?: unknown;
  rmaNumero?: unknown;
  bloqueada?: unknown;
  createdAt?: unknown;
  totales?: { subtotal?: unknown; impuestos?: unknown; total?: unknown } | null;
  items?: ItemDevolucionDto[];
  historialEstados?: HistorialEstadoDto[];
  notasCompraIds?: unknown[];
  conciliacionNc?: { totalNotas?: unknown; diferencia?: unknown; conciliada?: unknown } | null;
  comprobanteContable?: { tipo?: unknown; numero?: unknown } | null;
  evidencias?: Array<{ evidenciaId?: unknown; id?: unknown; nombre?: unknown; mimetype?: unknown; tamanoBytes?: unknown; fecha?: unknown; cargadoPorNombre?: unknown }>;
}

/** Tamaño legible de un archivo. */
const tamanoLegible = (bytes: unknown): string => {
  const b = num(bytes);
  return b >= 1024 * 1024 ? `${(b / (1024 * 1024)).toFixed(1)} MB` : `${Math.max(1, Math.round(b / 1024))} KB`;
};

/** Mapea las evidencias de la devolución (solo las que tienen archivo propio: `evidenciaId`). */
export const mapearEvidencias = (lista: DevolucionDto['evidencias']): EvidenciaDevolucionVista[] => (Array.isArray(lista) ? lista : [])
  .filter((e) => e?.evidenciaId || e?.id)
  .map((e) => ({
    id: adminEntityId(e.evidenciaId ?? e.id),
    nombre: String(e?.nombre ?? 'evidencia'),
    mimetype: String(e?.mimetype ?? ''),
    esPdf: String(e?.mimetype ?? '') === 'application/pdf',
    tamanoTexto: tamanoLegible(e?.tamanoBytes),
    fechaTexto: formatearFechaHora(e?.fecha),
    cargadoPor: String(e?.cargadoPorNombre ?? ''),
  }));

/** Mapea un documento de la API al modelo de vista. @param d DTO crudo. */
export const mapearDevolucion = (d: DevolucionDto | null | undefined): DevolucionVista => {
  const moneda = String(d?.moneda || 'COP');
  const totales: NonNullable<DevolucionDto['totales']> = d?.totales ?? {};
  return {
    id: adminEntityId(d),
    numero: String(d?.numero ?? ''),
    estadoCodigo: String(d?.estadoCodigo ?? ''),
    proveedorId: adminEntityId(d?.proveedorId),
    recepcionId: adminEntityId(d?.recepcionId),
    tipoDevolucionId: adminEntityId(d?.tipoDevolucionId),
    motivoId: adminEntityId(d?.motivoId),
    bodegaSalida: String(d?.bodegaSalida ?? ''),
    moneda,
    observacion: String(d?.observacion ?? ''),
    rmaNumero: String(d?.rmaNumero ?? ''),
    bloqueada: Boolean(d?.bloqueada),
    subtotalTexto: formatearMoneda(totales.subtotal, moneda),
    impuestosTexto: formatearMoneda(totales.impuestos, moneda),
    totalTexto: formatearMoneda(totales.total, moneda),
    total: num(totales.total),
    creadaTexto: formatearFechaHora(d?.createdAt),
    items: (Array.isArray(d?.items) ? d.items : []).map((i: ItemDevolucionDto, n: number) => ({
      clave: `${i?.recepcionItemIndex ?? n}-${i?.sku ?? ''}`,
      recepcionItemIndex: num(i?.recepcionItemIndex),
      sku: String(i?.sku ?? ''),
      bodega: String(i?.bodega ?? ''),
      cantidad: num(i?.cantidad),
      cantidadTexto: formatearCantidad(i?.cantidad),
      costoUnitarioTexto: formatearMoneda(i?.costoUnitario, moneda),
      subtotalTexto: formatearMoneda(i?.subtotal, moneda),
    })),
    historial: (Array.isArray(d?.historialEstados) ? d.historialEstados : []).map((h: HistorialEstadoDto, n: number) => ({
      clave: `${n}-${h?.hacia ?? ''}`,
      desde: String(h?.desde ?? ''),
      hacia: String(h?.hacia ?? ''),
      accionTexto: etiquetaDeCodigo(String(h?.accion ?? '')),
      fechaTexto: formatearFechaHora(h?.fecha),
      ip: String(h?.ip ?? ''),
      usuario: String(h?.usuarioNombre ?? ''),
    })),
    notasCompraIds: (Array.isArray(d?.notasCompraIds) ? d.notasCompraIds : []).map((n: unknown) => adminEntityId(n)),
    conciliacion: {
      totalNotasTexto: formatearMoneda(d?.conciliacionNc?.totalNotas, moneda),
      diferenciaTexto: formatearMoneda(d?.conciliacionNc?.diferencia, moneda),
      conciliada: Boolean(d?.conciliacionNc?.conciliada),
    },
    comprobanteTexto: [d?.comprobanteContable?.tipo, d?.comprobanteContable?.numero].filter(Boolean).join(' ') || '',
    evidencias: mapearEvidencias(d?.evidencias),
  };
};

/** Transición permitida del catálogo tal como la entrega la API (campos opcionales). */
export interface TransicionDto {
  accion?: unknown;
  nombre?: unknown;
  estadoDestinoCodigo?: unknown;
  aplicaKardex?: unknown;
  generaComprobanteContable?: unknown;
  consumeDocumentoSoporte?: unknown;
  generaReversa?: unknown;
  esFinal?: unknown;
  requiereAprobacion?: unknown;
  requiereNotaCredito?: unknown;
}

/** Mapea una transición permitida del catálogo a su vista. @param t DTO crudo. */
export const mapearTransicion = (t: TransicionDto | null | undefined): TransicionVista => ({
  accion: String(t?.accion ?? ''),
  slug: slugAccion(String(t?.accion ?? '')),
  etiqueta: String(t?.nombre || '') || etiquetaDeCodigo(String(t?.accion ?? '')),
  estadoDestinoCodigo: String(t?.estadoDestinoCodigo ?? ''),
  contable: Boolean(t?.aplicaKardex || t?.generaComprobanteContable || t?.consumeDocumentoSoporte || t?.generaReversa),
  destructiva: Boolean(t?.esFinal || t?.generaReversa),
  requiereAprobacion: Boolean(t?.requiereAprobacion),
  requiereNotaCredito: Boolean(t?.requiereNotaCredito),
});

/** Línea devolvible tal como la entrega la API (campos opcionales). */
export interface DisponibleItemDto {
  recepcionItemIndex?: unknown;
  sku?: unknown;
  recibida?: unknown;
  devuelta?: unknown;
  disponible?: unknown;
  costoUnitario?: unknown;
  existencia?: unknown;
  bodega?: unknown;
}

/** Mapea una línea devolvible. @param d DTO crudo. */
export const mapearDisponible = (d: DisponibleItemDto | null | undefined): DisponibleItemVista => ({
  recepcionItemIndex: num(d?.recepcionItemIndex),
  sku: String(d?.sku ?? ''),
  recibida: num(d?.recibida),
  devuelta: num(d?.devuelta),
  disponible: num(d?.disponible),
  costoUnitario: num(d?.costoUnitario),
  disponibleTexto: formatearCantidad(d?.disponible),
  costoUnitarioTexto: formatearMoneda(d?.costoUnitario),
  existencia: d?.existencia == null ? null : num(d.existencia),
  existenciaTexto: d?.existencia == null ? '—' : formatearCantidad(d.existencia),
  bodega: String(d?.bodega ?? ''),
});

/**
 * Máximo a devolver de una línea: lo pendiente de la recepción y, si la devolución saca mercancía, nunca más que el kardex.
 * @param d Línea devolvible.
 * @param afectaInventario `false` solo para tipos de devolución que no mueven inventario.
 */
export function maximoDevolvible(d: DisponibleItemVista, afectaInventario = true): number {
  if (!afectaInventario || d.existencia === null) return d.disponible;
  return Math.max(0, Math.min(d.disponible, d.existencia));
}

/**
 * Lista devoluciones con filtros y paginación en el servidor.
 * @param filtros Filtros (los vacíos se omiten).
 * @param signal Cancelación de la petición anterior (debounce).
 * @returns Página mapeada.
 * Endpoint: GET /api/inventario/compras/devoluciones — `{ ok, total, page, limit, items }`. Errores: ErrorCompras. Caché: la pone el hook. Hook: useDevolucionesCompra.
 */
export async function listarDevoluciones(filtros: DevolucionFiltros = {}, signal?: AbortSignal): Promise<PaginaDevoluciones> {
  try {
    const resp = await apiFetch(`${BASE}${armarQuery({ ...filtros })}`, { method: 'GET', signal, modulo: MODULO });
    const limit = num(resp?.limit) || filtros.limit || 20;
    const total = num(resp?.total);
    return {
      items: (Array.isArray(resp?.items) ? resp.items : []).map(mapearDevolucion),
      total,
      page: num(resp?.page) || filtros.page || 1,
      limit,
      paginas: Math.max(1, Math.ceil(total / limit)),
    };
  } catch (error) {
    throw traducirErrorCompras(error, 'No se pudo cargar la lista de devoluciones.');
  }
}

/**
 * Obtiene el detalle y las transiciones permitidas (los botones salen de aquí).
 * @param id Id público de la devolución.
 * Endpoint: GET /api/inventario/compras/devoluciones/{id} — `{ ok, data, transicionesPermitidas }`. Errores: ErrorCompras. Caché: la pone el hook. Hook: useDevolucionCompra y prefetch.
 */
export async function obtenerDevolucion(id: string, signal?: AbortSignal): Promise<DetalleDevolucion> {
  try {
    const resp = await apiFetch(`${BASE}/${adminEntityIdForPath(id)}`, { method: 'GET', signal, modulo: MODULO });
    return {
      devolucion: mapearDevolucion(resp?.data),
      transiciones: (Array.isArray(resp?.transicionesPermitidas) ? resp.transicionesPermitidas : []).map(mapearTransicion),
    };
  } catch (error) {
    throw traducirErrorCompras(error, 'No se pudo cargar la devolución.');
  }
}

/**
 * Cantidades devolvibles por ítem de una recepción.
 * @param recepcionId Id de la recepción.
 * Endpoint: GET /api/inventario/compras/devoluciones/recepciones/{recepcionId}/disponible — `{ ok, total, data }`. Errores: ErrorCompras. Caché: la pone el hook. Hook: useCrearDevolucion.
 */
export async function obtenerDisponibleRecepcion(recepcionId: string, signal?: AbortSignal): Promise<DisponibleItemVista[]> {
  try {
    const resp = await apiFetch(`${BASE}/recepciones/${adminEntityIdForPath(recepcionId)}/disponible`, { method: 'GET', signal, modulo: MODULO });
    return (Array.isArray(resp?.data) ? resp.data : []).map(mapearDisponible);
  } catch (error) {
    throw traducirErrorCompras(error, 'No se pudo calcular lo devolvible de la recepción.');
  }
}

/**
 * Aviso inmediato de una línea cuando lo escrito supera lo que se puede devolver.
 * @returns Texto del aviso, o `''` si la cantidad cabe.
 */
export function avisoCantidad(d: DisponibleItemVista, cantidad: number, afectaInventario = true): string {
  if (!(cantidad > maximoDevolvible(d, afectaInventario))) return '';
  if (afectaInventario && d.existencia !== null && d.existencia < d.disponible) return `Supera el stock: en kardex hay ${d.existenciaTexto}.`;
  return `Supera lo pendiente de la recepción: ${d.disponibleTexto}.`;
}

/**
 * Validación ANTICIPADA de la selección (requeridos y cantidad <= disponible que entregó la API).
 * La regla de negocio real vive en el backend; esto solo da respuesta inmediata.
 * @returns Mensajes de error (vacío si todo está bien).
 */
export function validarCreacion(input: Partial<CrearDevolucionInput>, disponible: DisponibleItemVista[], afectaInventario = true): string[] {
  // Varias líneas pueden compartir SKU y bodega: la existencia del kardex se consume entre todas.
  const pedido = new Map<string, number>();
  const errores: string[] = [];
  if (!input.tipoDevolucionId) errores.push('Seleccione el tipo de devolución.');
  if (!input.motivoId) errores.push('Seleccione el motivo.');
  if (!input.recepcionId) errores.push('Seleccione la recepción de origen.');
  const items = input.items ?? [];
  if (!items.length) errores.push('Indique la cantidad a devolver de al menos un ítem.');
  items.forEach((it) => {
    const d = disponible.find((x) => x.recepcionItemIndex === it.recepcionItemIndex);
    if (!d) errores.push(`El ítem ${it.recepcionItemIndex} no pertenece a la recepción.`);
    else if (!(it.cantidad > 0)) errores.push(`La cantidad de ${d.sku} debe ser mayor a 0.`);
    else if (it.cantidad > d.disponible) errores.push(`La cantidad de ${d.sku} supera lo disponible (${d.disponibleTexto}).`);
    else if (afectaInventario && d.existencia !== null) {
      const clave = JSON.stringify([d.sku, d.bodega]);
      const total = (pedido.get(clave) ?? 0) + it.cantidad;
      pedido.set(clave, total);
      if (total > d.existencia) errores.push(`La cantidad de ${d.sku} supera la existencia en kardex (${d.existenciaTexto}).`);
    }
  });
  return errores;
}

/**
 * Totales de la selección (presentación). Pura: se memoriza en el hook por referencia de entradas.
 * @returns Subtotal estimado y su texto formateado.
 */
export function calcularTotalesSeleccion(items: SeleccionItem[], disponible: DisponibleItemVista[]): { subtotal: number; subtotalTexto: string } {
  const subtotal = items.reduce((acc, it) => {
    const d = disponible.find((x) => x.recepcionItemIndex === it.recepcionItemIndex);
    return acc + (d ? d.costoUnitario * (it.cantidad > 0 ? it.cantidad : 0) : 0);
  }, 0);
  return { subtotal, subtotalTexto: formatearMoneda(subtotal) };
}

/**
 * Crea una devolución en BORRADOR (no contable).
 * @param input Datos del formulario.
 * @returns La devolución creada.
 * Endpoint: POST /api/inventario/compras/devoluciones — 201 `{ ok, msg, data }`. Errores: ErrorCompras. Sin caché. Hook: useCrearDevolucion.
 */
export async function crearDevolucion(input: CrearDevolucionInput): Promise<DevolucionVista> {
  try {
    const resp = await apiFetch(BASE, { method: 'POST', body: input, modulo: MODULO });
    return mapearDevolucion(resp?.data);
  } catch (error) {
    throw traducirErrorCompras(error, 'No se pudo crear la devolución.');
  }
}

/**
 * Edita una devolución (si el estado lo permite). Acción barata y reversible: el hook puede usar optimismo.
 * @param id Id público.
 * @param cambios Campos editables (observación, ítems, rmaNumero...).
 * Endpoint: PUT /api/inventario/compras/devoluciones/{id} — `{ ok, msg, data }`. Errores: ErrorCompras. Sin caché. Hook: NO EXISTE (ningún hook la usa).
 */
export async function editarDevolucion(id: string, cambios: Record<string, unknown>): Promise<DevolucionVista> {
  try {
    const resp = await apiFetch(`${BASE}/${adminEntityIdForPath(id)}`, { method: 'PUT', body: cambios, modulo: MODULO });
    return mapearDevolucion(resp?.data);
  } catch (error) {
    throw traducirErrorCompras(error, 'No se pudo editar la devolución.');
  }
}

/** Resultado de una acción: la devolución en su nuevo estado y si fue una repetición idempotente. */
export interface ResultadoAccion {
  devolucion: DevolucionVista;
  idempotente: boolean;
}

/**
 * Ejecuta una transición del flujo. SIN optimismo: el hook bloquea el botón hasta la respuesta.
 * La llave `Idempotency-Key` la genera y reutiliza {@link ejecutarAccionContable} (doble clic o reintento no duplican).
 * @param params `accion` es el código de la transición (`REGISTRAR_NC`) o su slug; `comentario`/`notaCompraId` opcionales.
 * @returns Devolución actualizada.
 * @throws ErrorCompras con mensaje traducido (409 de transición o periodo cerrado incluidos).
 * Endpoint: POST /api/inventario/compras/devoluciones/{id}/acciones/{accion} — `{ ok, idempotente, data }`, envía Idempotency-Key. Errores: ErrorCompras. Sin caché. Hook: useDevolucionCompra.
 */
export function ejecutarAccionDevolucion(params: { id: string; accion: string; comentario?: string; notaCompraId?: string }): Promise<ResultadoAccion> {
  const slug = slugAccion(params.accion);
  const id = adminEntityId(params.id);
  return ejecutarAccionContable(`devolucion-compra:${id}:${slug}`, async (idempotencyKey) => {
    const body: Record<string, string> = {};
    if (params.comentario?.trim()) body.comentario = params.comentario.trim();
    if (params.notaCompraId) body.notaCompraId = params.notaCompraId;
    const resp = await apiFetch(`${BASE}/${adminEntityIdForPath(id)}/acciones/${encodeURIComponent(slug)}`, {
      method: 'POST', body, headers: { 'Idempotency-Key': idempotencyKey }, modulo: MODULO,
    });
    return { devolucion: mapearDevolucion(resp?.data), idempotente: Boolean(resp?.idempotente) };
  });
}

/**
 * Registra la nota crédito del proveedor (XML) asociada a la devolución.
 * @param id Id público de la devolución.
 * @param datos XML y datos opcionales de concepto/factura.
 * Endpoint: POST /api/inventario/compras/devoluciones/{id}/nota-credito — 201 `{ ok, msg, data }`, envía Idempotency-Key. Errores: ErrorCompras. Sin caché. Hook: NO EXISTE (ningún hook la usa).
 */
export function importarNotaCreditoDevolucion(id: string, datos: { xml: string; facturaProveedorId?: string; conceptoId?: string; conceptoCodigo?: string }): Promise<unknown> {
  return ejecutarAccionContable(`devolucion-compra:${adminEntityId(id)}:nota-credito`, async (idempotencyKey) => (
    apiFetch(`${BASE}/${adminEntityIdForPath(id)}/nota-credito`, {
      method: 'POST', body: datos, headers: { 'Idempotency-Key': idempotencyKey }, modulo: MODULO,
    })
  ));
}

/**
 * Adjunta una evidencia (PNG, JPG o PDF) a la devolución en borrador. Multipart, campo `archivo`.
 * Endpoint: POST /api/inventario/compras/devoluciones/{id}/evidencias — 201 `{ ok, msg, data }`. Errores: ErrorCompras. Hook: useEvidenciasDevolucion.
 */
export async function adjuntarEvidenciaDevolucion(id: string, archivo: File): Promise<EvidenciaDevolucionVista[]> {
  try {
    const cuerpo = new FormData();
    cuerpo.append('archivo', archivo, archivo.name);
    const resp = await apiFetch(`${BASE}/${adminEntityIdForPath(id)}/evidencias`, { method: 'POST', body: cuerpo, modulo: MODULO });
    return mapearEvidencias(Array.isArray(resp?.data) ? resp.data.map((e: Record<string, unknown>) => ({ ...e, evidenciaId: e.id })) : []);
  } catch (error) {
    throw traducirErrorCompras(error, 'No se pudo adjuntar la evidencia.');
  }
}

/**
 * Descarga una evidencia como Blob (imagen o PDF).
 * Endpoint: GET /api/inventario/compras/devoluciones/{id}/evidencias/{evidenciaId}. Errores: ErrorCompras. Hook: useEvidenciasDevolucion.
 */
export async function descargarEvidenciaDevolucion(id: string, evidenciaId: string): Promise<Blob> {
  try {
    const response = await apiFetch<Response>(`${BASE}/${adminEntityIdForPath(id)}/evidencias/${adminEntityIdForPath(evidenciaId)}`, { method: 'GET', responseType: 'raw', modulo: MODULO });
    return await response.blob();
  } catch (error) {
    throw traducirErrorCompras(error, 'No se pudo abrir la evidencia.');
  }
}

/**
 * Quita una evidencia de la devolución en borrador.
 * Endpoint: DELETE /api/inventario/compras/devoluciones/{id}/evidencias/{evidenciaId} — `{ ok, msg, data }`. Errores: ErrorCompras. Hook: useEvidenciasDevolucion.
 */
export async function quitarEvidenciaDevolucion(id: string, evidenciaId: string): Promise<void> {
  try {
    await apiFetch(`${BASE}/${adminEntityIdForPath(id)}/evidencias/${adminEntityIdForPath(evidenciaId)}`, { method: 'DELETE', modulo: MODULO });
  } catch (error) {
    throw traducirErrorCompras(error, 'No se pudo quitar la evidencia.');
  }
}

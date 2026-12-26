/**
 * Service de la factura de proveedor (registro manual o con PDF anexo) y de los documentos de referencia de compra.
 *
 * Capa services (adaptador HTTP): llamadas por `apiFetch` y mapeo de DTO a modelo de vista. Los tipos y las reglas puras
 * viven en `utils/compras/facturaProveedor.ts`.
 * Endpoints:
 * - GET  /api/inventario/compras/documentos-referencia — órdenes, recepciones y facturas agrupadas.
 * - POST /api/inventario/compras/facturas-proveedor — multipart con el PDF opcional (`pdf`).
 * - GET  /api/inventario/compras/facturas-proveedor/{id}/pdf — PDF anexo.
 * EN: Supplier invoice (manual/PDF) and purchase reference documents service.
 */
import { apiFetch } from '@/app/services/api';
import { adminEntityId, adminEntityIdForPath } from '@/app/utils/adminEntityId';
import { armarQuery, formatearFecha, formatearMoneda } from './comprasFormato';
import { ejecutarAccionContable, traducirErrorCompras } from './erroresComprasService';
import {
  ETIQUETAS_REFERENCIA,
  type DocumentoCompraVista, type DocumentosReferencia, type FacturaProveedorCreada, type FacturaProveedorInput, type TipoDocumentoCompra, type TipoReferenciaOrden,
} from '@/app/utils/compras/facturaProveedor';

const BASE = '/api/inventario/compras';
const MODULO = 'Compras';

type Abierto = Record<string, unknown> | null | undefined;
const s = (v: unknown): string => (v === undefined || v === null ? '' : String(v));
const n = (v: unknown): number => (Number.isFinite(Number(v)) ? Number(v) : 0);

const textoOrigen = (origen: string): string => ({ XML: 'XML DIAN', MANUAL: 'Manual', PDF: 'PDF anexo' }[origen] || origen);

/** Mapea un DTO del backend a la vista (puro). EN: Maps a reference DTO to the view model. */
export function mapearDocumento(d: Abierto, tipo: TipoDocumentoCompra): DocumentoCompraVista {
  const ref = (d?.referencia ?? {}) as Abierto;
  const referenciaTipo = (s(ref?.tipo) as TipoReferenciaOrden) || '';
  const proveedor = s(d?.proveedorNombre) || (s(d?.nitProveedor) ? `NIT ${s(d?.nitProveedor)}` : '');
  const total = n(d?.total);
  const partes: string[] = [];
  if (proveedor) partes.push(proveedor);
  if (tipo === 'ORDEN_COMPRA') {
    if (s(d?.numeroFacturaElectronico)) partes.push(`FE ${s(d?.numeroFacturaElectronico)}`);
    if (s(d?.numeroRemision)) partes.push(`Remisión ${s(d?.numeroRemision)}`);
  } else if (s(d?.numeroOrden)) {
    partes.push(`Orden ${s(d?.numeroOrden)}`);
  }
  if (tipo === 'FACTURA_VENTA') {
    const cliente = s(d?.clienteNombre) || s(d?.emailCliente);
    if (cliente) partes.push(cliente);
    if (s(d?.clienteDocumento)) partes.push(`Doc. ${s(d?.clienteDocumento)}`);
    if (s(d?.estado) === 'CANCELADO') partes.push('Anulada');
    if (s(d?.transmisionDian)) partes.push(`DIAN ${s(d?.transmisionDian)}`);
  }
  if (tipo === 'FACTURA_PROVEEDOR') {
    partes.push(textoOrigen(s(d?.origen)));
    if (referenciaTipo) partes.push(`${ETIQUETAS_REFERENCIA[referenciaTipo]} ${s(ref?.numero)}`);
  }
  const id = adminEntityId(d?.id);
  return {
    clave: `${tipo}:${id}`,
    id,
    tipo,
    numero: s(d?.numero) || '—',
    ordenCompraId: adminEntityId(d?.ordenCompraId),
    numeroOrden: s(d?.numeroOrden) || (tipo === 'ORDEN_COMPRA' ? s(d?.numero) : ''),
    proveedorNombre: s(d?.proveedorNombre),
    nitProveedor: s(d?.nitProveedor),
    detalle: partes.join(' · '),
    totalTexto: total > 0 ? formatearMoneda(total) : '',
    total,
    fechaTexto: formatearFecha(s(d?.fecha || d?.fechaFactura) || undefined),
    seleccionable: Boolean(d?.seleccionable),
    motivo: s(d?.motivo),
    numeroRemision: s(d?.numeroRemision),
    numeroFacturaElectronico: s(d?.numeroFacturaElectronico),
    referenciaTipo,
    origen: s(d?.origen),
    tienePdf: Boolean(d?.tienePdf),
  };
}

/**
 * Lista los documentos de referencia de compra agrupados.
 * Endpoint: GET /api/inventario/compras/documentos-referencia — `{ ok, data: { ordenes, recepciones, facturas, facturasVenta } }`.
 * Errores: ErrorCompras. Caché: la pone el hook (useDocumentosReferenciaCompra).
 * @param filtros Texto de búsqueda y NIT del proveedor (opcionales). @param signal Cancelación.
 */
export async function listarDocumentosReferencia(filtros: { buscar?: string; proveedorNit?: string } = {}, signal?: AbortSignal): Promise<DocumentosReferencia> {
  try {
    const resp = await apiFetch(`${BASE}/documentos-referencia${armarQuery({ buscar: filtros.buscar?.trim().slice(0, 60), proveedorNit: filtros.proveedorNit?.trim() })}`, { method: 'GET', signal, modulo: MODULO });
    const data = (resp?.data ?? {}) as Record<string, unknown>;
    const lista = (v: unknown): Abierto[] => (Array.isArray(v) ? v : []);
    return {
      ordenes: lista(data.ordenes).map((d) => mapearDocumento(d, 'ORDEN_COMPRA')),
      recepciones: lista(data.recepciones).map((d) => mapearDocumento(d, 'RECEPCION_COMPRA')),
      facturas: lista(data.facturas).map((d) => mapearDocumento(d, 'FACTURA_PROVEEDOR')),
      facturasVenta: lista(data.facturasVenta).map((d) => mapearDocumento(d, 'FACTURA_VENTA')),
    };
  } catch (error) {
    throw traducirErrorCompras(error, 'No se pudieron cargar los documentos de compra.');
  }
}

/**
 * Registra la factura del proveedor (manual o con PDF). Envía multipart; contable: lleva Idempotency-Key.
 * Endpoint: POST /api/inventario/compras/facturas-proveedor — 201 `{ ok, msg, data }`.
 * Errores: ErrorCompras. Sin caché (el hook invalida los documentos de referencia).
 */
export function registrarFacturaProveedor(f: FacturaProveedorInput, pdf: File | null): Promise<FacturaProveedorCreada> {
  return ejecutarAccionContable(`factura-proveedor:${f.ordenCompraId}:${f.numeroFactura.trim().toUpperCase()}`, async (idempotencyKey) => {
    const cuerpo = new FormData();
    cuerpo.append('ordenCompraId', f.ordenCompraId);
    cuerpo.append('referenciaTipo', f.referenciaTipo);
    cuerpo.append('numeroFactura', f.numeroFactura.trim());
    cuerpo.append('fechaFactura', f.fechaFactura);
    cuerpo.append('valorTotal', String(Number(f.valorTotal)));
    if (f.cufe.trim()) cuerpo.append('cufe', f.cufe.trim());
    if (pdf) cuerpo.append('pdf', pdf, pdf.name);
    const resp = await apiFetch(`${BASE}/facturas-proveedor`, { method: 'POST', body: cuerpo, headers: { 'Idempotency-Key': idempotencyKey }, modulo: MODULO });
    const d = (resp?.data ?? {}) as Record<string, unknown>;
    const aviso = s(d.mensajeValidacion);
    return { id: adminEntityId(d.id), numero: s(d.numero), origen: s(d.origen), aviso: aviso === 'Registrada sin validación DIAN.' ? '' : aviso };
  });
}

/**
 * Descarga el PDF anexo de una factura de proveedor.
 * Endpoint: GET /api/inventario/compras/facturas-proveedor/{id}/pdf — application/pdf.
 */
export async function descargarPdfFacturaProveedor(id: string): Promise<Blob> {
  try {
    const response = await apiFetch<Response>(`${BASE}/facturas-proveedor/${adminEntityIdForPath(id)}/pdf`, { method: 'GET', responseType: 'raw', modulo: MODULO });
    return await response.blob();
  } catch (error) {
    throw traducirErrorCompras(error, 'No se pudo abrir el PDF de la factura.');
  }
}

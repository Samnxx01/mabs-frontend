/**
 * Adaptador HTTP del documento soporte electrónico: `POST /api/billing/documentos-soporte` (emite y transmite),
 * `POST /api/billing/documentos-soporte/previsualizar` (sin efectos) y `GET /api/billing/documentos-soporte` (página).
 * Normaliza las respuestas a los tipos de la aplicación.
 * EN: HTTP adapter of the electronic support document.
 */
import { apiFetch } from '@/app/services/api';
import type {
  DocumentoSoporteEmitido, EstadoSoporte, PaginaDocumentosSoporte, SolicitudDocumentoSoporte, TotalesSoporte, TributoSoporte, VistaPreviaSoporte,
} from '@/app/types/documentoSoporte';

type Objeto = Record<string, unknown>;

const CODIGO_DUPLICADO = 'DOCUMENTO_SOPORTE_DUPLICADO';
const ESTADOS: EstadoSoporte[] = ['PENDIENTE', 'ENVIADO', 'ACEPTADO', 'RECHAZADO', 'FALLIDO'];
const RUTA = '/api/billing/documentos-soporte';
const MODULO = 'Documento soporte';

const objeto = (valor: unknown): Objeto => (valor && typeof valor === 'object' && !Array.isArray(valor) ? (valor as Objeto) : {});
const texto = (valor: unknown): string => (valor == null ? '' : String(valor));
const numero = (valor: unknown): number => (Number.isFinite(Number(valor)) ? Number(valor) : 0);
const lista = (valor: unknown): unknown[] => (Array.isArray(valor) ? valor : []);
const cuerpo = (respuesta: unknown): Objeto => {
  const r = objeto(respuesta);
  return r.data ? objeto(r.data) : r;
};

const aTotales = (valor: unknown): TotalesSoporte => {
  const t = objeto(valor);
  return {
    subtotal: numero(t.subtotal), baseGravada: numero(t.baseGravada), iva: numero(t.iva),
    impuestos: numero(t.impuestos), retenciones: numero(t.retenciones), total: numero(t.total),
  };
};

const aTributo = (valor: unknown): TributoSoporte => {
  const t = objeto(valor);
  return { codigoDian: texto(t.codigoDian), tarifa: numero(t.tarifa), base: numero(t.base), valor: numero(t.valor) };
};

/** Documento emitido o de la lista. */
export const aDocumentoSoporte = (valor: unknown): DocumentoSoporteEmitido => {
  const d = objeto(valor);
  const id = texto(d.id ?? d.iud ?? d._id);
  if (!id) throw new Error('El servidor no devolvió el documento soporte. Reintente: la clave se conserva y no se duplica.');
  const estado = ESTADOS.find((e) => e === d.estado) ?? 'PENDIENTE';
  const vendedor = objeto(d.vendedor);
  return {
    id, numero: texto(d.numero), cuds: texto(d.cuds), fecha: texto(d.fecha), hora: texto(d.hora), procedencia: texto(d.procedencia),
    vendedor: { nombre: texto(vendedor.nombre), nit: texto(vendedor.nit) },
    totales: aTotales(d.totales), estado,
    ambiente: d.ambiente ? texto(d.ambiente) : null,
    mensaje: d.mensaje ? texto(d.mensaje) : null,
    creadoEn: d.creadoEn ? texto(d.creadoEn) : null,
  };
};

/** El documento que acompaña al 409 de llave repetida; null si el error es otro. */
export const documentoDeDuplicado = (error: unknown): DocumentoSoporteEmitido | null => {
  const e = objeto(error);
  if (e.codigo !== CODIGO_DUPLICADO || !e.data) return null;
  return aDocumentoSoporte(e.data);
};

export const esDocumentoDuplicado = (error: unknown): boolean => objeto(error).codigo === CODIGO_DUPLICADO;

/** Vista previa 200: importes del servidor. */
export const aVistaPreviaSoporte = (respuesta: unknown): VistaPreviaSoporte => {
  const d = cuerpo(respuesta);
  const comprador = objeto(d.comprador);
  const vendedor = objeto(d.vendedor);
  const res = objeto(d.resolucion);
  return {
    ambiente: texto(d.ambiente),
    comprador: { nombre: texto(comprador.nombre ?? comprador.razonSocial), nit: texto(comprador.nit), dv: texto(comprador.dv) },
    vendedor: {
      nombre: texto(vendedor.nombre), nit: texto(vendedor.nit), dv: texto(vendedor.dv), tipoDocumento: texto(vendedor.tipoDocumento),
      direccion: texto(vendedor.direccion), ciudad: texto(vendedor.ciudad), pais: texto(vendedor.pais), email: texto(vendedor.email),
    },
    procedencia: texto(d.procedencia),
    resolucion: {
      numeroResolucion: texto(res.numeroResolucion), prefijo: texto(res.prefijo), rangoDesde: texto(res.rangoDesde),
      rangoHasta: texto(res.rangoHasta), vigenciaHasta: texto(res.vigenciaHasta).slice(0, 10),
    },
    fecha: texto(d.fecha),
    formaPago: d.formaPago === 'CREDITO' ? 'CREDITO' : 'CONTADO',
    fechaVencimiento: d.fechaVencimiento ? texto(d.fechaVencimiento) : null,
    medioPago: texto(d.medioPago),
    observaciones: texto(d.observaciones),
    lineas: lista(d.lineas).map((valor) => {
      const l = objeto(valor);
      return {
        descripcion: texto(l.descripcion), cantidad: numero(l.cantidad), precioUnitario: numero(l.precioUnitario), subtotal: numero(l.subtotal),
        fechaCompra: texto(l.fechaCompra), formaGeneracion: texto(l.formaGeneracion),
        impuestos: lista(l.impuestos).map(aTributo), retenciones: lista(l.retenciones).map(aTributo),
      };
    }),
    totales: aTotales(d.totales),
    avisos: lista(d.avisos).map(texto).filter(Boolean),
  };
};

/** Mismas validaciones que la emisión, sin consecutivo ni escritura. */
export async function previsualizarDocumentoSoporte(solicitud: SolicitudDocumentoSoporte, signal?: AbortSignal): Promise<VistaPreviaSoporte> {
  return aVistaPreviaSoporte(await apiFetch(`${RUTA}/previsualizar`, { method: 'POST', body: solicitud, signal, modulo: MODULO }));
}

/** Toma consecutivo, guarda y transmite a la DIAN; `estado` dice el resultado. */
export async function emitirDocumentoSoporte(solicitud: SolicitudDocumentoSoporte): Promise<DocumentoSoporteEmitido> {
  return aDocumentoSoporte(cuerpo(await apiFetch(RUTA, { method: 'POST', body: solicitud, modulo: MODULO })));
}

/** Página de documentos del tenant, del más reciente al más antiguo. */
export async function listarDocumentosSoporte(
  { page, limite }: { page: number; limite: 10 | 20 | 50 }, signal?: AbortSignal,
): Promise<PaginaDocumentosSoporte> {
  const query = new URLSearchParams({ page: String(page), limite: String(limite) });
  const r = objeto(await apiFetch(`${RUTA}?${query.toString()}`, { signal, modulo: MODULO }));
  return { datos: lista(r.data).map(aDocumentoSoporte), page: numero(r.page) || page, limite: numero(r.limite) || limite, hayMas: r.hayMas === true };
}

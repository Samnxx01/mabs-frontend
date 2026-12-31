/**
 * Adaptador HTTP del documento equivalente electrónico POS: `POST /api/pos/documentos-equivalentes` (emite; transmite
 * si la caja está en envío automático), `POST …/{id}/transmitir` (envío manual), `POST /api/pos/documentos-equivalentes/previsualizar` (sin efectos) y `GET /api/pos/documentos-equivalentes`
 * (página). Normaliza las respuestas a los tipos de la aplicación.
 * EN: HTTP adapter of the POS electronic equivalent document.
 */
import { apiFetch } from '@/app/services/api';
import type {
  DocumentoPosEmitido, EstadoDocumentoPos, ImpuestoLineaPos, PaginaDocumentosPos, SolicitudDocumentoPos, TotalesPos, VistaPreviaPos,
} from '@/app/types/documentoPos';

type Objeto = Record<string, unknown>;

const CODIGO_DUPLICADO = 'DOCUMENTO_POS_DUPLICADO';
const ESTADOS: EstadoDocumentoPos[] = ['PENDIENTE', 'ENVIADO', 'ACEPTADO', 'RECHAZADO', 'FALLIDO'];
const RUTA = '/api/pos/documentos-equivalentes';
const MODULO = 'POS electrónico';

const objeto = (valor: unknown): Objeto => (valor && typeof valor === 'object' && !Array.isArray(valor) ? (valor as Objeto) : {});
const texto = (valor: unknown): string => (valor == null ? '' : String(valor));
const numero = (valor: unknown): number => (Number.isFinite(Number(valor)) ? Number(valor) : 0);
const lista = (valor: unknown): unknown[] => (Array.isArray(valor) ? valor : []);
const cuerpo = (respuesta: unknown): Objeto => {
  const r = objeto(respuesta);
  return r.data ? objeto(r.data) : r;
};

const aTotales = (valor: unknown): TotalesPos => {
  const t = objeto(valor);
  return { subtotal: numero(t.subtotal), iva: numero(t.iva), inc: numero(t.inc), ica: numero(t.ica), impuestos: numero(t.impuestos), total: numero(t.total) };
};

const aImpuesto = (valor: unknown): ImpuestoLineaPos => {
  const t = objeto(valor);
  return { codigoDian: texto(t.codigoDian), nombre: texto(t.nombre), tarifa: numero(t.tarifa), base: numero(t.base), valor: numero(t.valor) };
};

/** Documento emitido o de la lista. */
export const aDocumentoPos = (valor: unknown): DocumentoPosEmitido => {
  const d = objeto(valor);
  const id = texto(d.id ?? d.iud ?? d._id);
  if (!id) throw new Error('El servidor no devolvió el documento POS. Reintente: la clave se conserva y no se duplica.');
  const comprador = d.comprador ? objeto(d.comprador) : null;
  return {
    id, numero: texto(d.numero), cude: texto(d.cude), fecha: texto(d.fecha), hora: texto(d.hora),
    consecutivoTurno: d.consecutivoTurno == null ? null : numero(d.consecutivoTurno),
    comprador: comprador ? { numero: texto(comprador.numero), nombre: texto(comprador.nombre) } : null,
    totales: aTotales(d.totales), recibido: numero(d.recibido), cambio: numero(d.cambio),
    estado: ESTADOS.find((e) => e === d.estado) ?? 'PENDIENTE',
    modoEnvio: d.modoEnvio === 'MANUAL' ? 'MANUAL' : 'AUTOMATICO',
    ambiente: d.ambiente ? texto(d.ambiente) : null,
    mensaje: d.mensaje ? texto(d.mensaje) : null,
    creadoEn: d.creadoEn ? texto(d.creadoEn) : null,
  };
};

/** El documento que acompaña al 409 de llave repetida; null si el error es otro. */
export const documentoPosDeDuplicado = (error: unknown): DocumentoPosEmitido | null => {
  const e = objeto(error);
  if (e.codigo !== CODIGO_DUPLICADO || !e.data) return null;
  return aDocumentoPos(e.data);
};

/** Vista previa 200: importes del servidor. */
export const aVistaPreviaPos = (respuesta: unknown): VistaPreviaPos => {
  const d = cuerpo(respuesta);
  const emisor = objeto(d.emisor);
  const comprador = objeto(d.comprador);
  const caja = objeto(d.caja);
  const res = objeto(d.resolucion);
  return {
    ambiente: texto(d.ambiente),
    emisor: { nit: texto(emisor.nit), razonSocial: texto(emisor.razonSocial) },
    comprador: { numero: texto(comprador.numero), nombre: texto(comprador.nombre), tipoDocumento: texto(comprador.tipoDocumento) },
    caja: { codigo: texto(caja.codigo), nombre: texto(caja.nombre) },
    resolucion: {
      numeroResolucion: texto(res.numeroResolucion), prefijo: texto(res.prefijo), rangoDesde: texto(res.rangoDesde),
      rangoHasta: texto(res.rangoHasta), vigenciaHasta: texto(res.vigenciaHasta).slice(0, 10),
    },
    lineas: lista(d.lineas).map((valor) => {
      const l = objeto(valor);
      return {
        codigo: texto(l.codigo), descripcion: texto(l.descripcion), cantidad: numero(l.cantidad),
        precioUnitario: numero(l.precioUnitario), subtotal: numero(l.subtotal), impuestos: lista(l.impuestos).map(aImpuesto),
      };
    }),
    totales: aTotales(d.totales),
    pagos: lista(d.pagos).map((p) => ({ medio: texto(objeto(p).medio), valor: numero(objeto(p).valor) })),
    recibido: numero(d.recibido),
    cambio: numero(d.cambio),
    faltante: numero(d.faltante),
    avisos: lista(d.avisos).map(texto).filter(Boolean),
  };
};

/** Mismas validaciones y cálculos que la emisión, sin números, kardex ni escritura. */
export async function previsualizarDocumentoPos(solicitud: SolicitudDocumentoPos, signal?: AbortSignal): Promise<VistaPreviaPos> {
  return aVistaPreviaPos(await apiFetch(`${RUTA}/previsualizar`, { method: 'POST', body: solicitud, signal, modulo: MODULO }));
}

/** Descarga inventario, toma número, guarda y transmite a la DIAN; `estado` dice el resultado. */
export async function emitirDocumentoPos(solicitud: SolicitudDocumentoPos): Promise<DocumentoPosEmitido> {
  return aDocumentoPos(cuerpo(await apiFetch(RUTA, { method: 'POST', body: solicitud, modulo: MODULO })));
}

/**
 * Envía a la DIAN un tiquete en modo MANUAL que quedó pendiente o falló (`POST …/{id}/transmitir`). El servidor lo toma
 * una sola vez (409 si ya se envió o se está enviando). No se reintenta solo: es una escritura.
 */
export async function transmitirDocumentoPos(id: string): Promise<DocumentoPosEmitido> {
  return aDocumentoPos(cuerpo(await apiFetch(`${RUTA}/${encodeURIComponent(id)}/transmitir`, { method: 'POST', body: {}, modulo: MODULO })));
}

/** Página de documentos del tenant (opcionalmente de un turno), del más reciente al más antiguo. */
export async function listarDocumentosPos(
  { page, limite, turnoId }: { page: number; limite: 10 | 20 | 50; turnoId?: string | null }, signal?: AbortSignal,
): Promise<PaginaDocumentosPos> {
  const query = new URLSearchParams({ page: String(page), limite: String(limite) });
  if (turnoId) query.set('turnoId', turnoId);
  const r = objeto(await apiFetch(`${RUTA}?${query.toString()}`, { signal, modulo: MODULO }));
  return { datos: lista(r.data).map(aDocumentoPos), page: numero(r.page) || page, limite: numero(r.limite) || limite, hayMas: r.hayMas === true };
}

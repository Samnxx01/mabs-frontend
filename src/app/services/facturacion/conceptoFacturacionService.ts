/**
 * Adaptador HTTP de `/api/billing/conceptos-facturacion`. El tenant y la auditoría los resuelve el backend con el JWT.
 */
import { apiFetch } from '@/app/services/api';
import { adminEntityId, adminEntityIdForPath } from '@/app/utils/adminEntityId';
import type { ConceptoFacturacion, DatosConcepto, TratamientoIva } from '@/app/types/facturacionServicios';

const BASE = '/api/billing/conceptos-facturacion';
const MODULO = 'Conceptos de facturación';

const aConcepto = (d: Record<string, unknown>): ConceptoFacturacion => ({
  id: adminEntityId(d),
  codigo: String(d.codigo ?? ''),
  nombre: String(d.nombre ?? ''),
  descripcion: String(d.descripcion ?? ''),
  precioReferencia: d.precioReferencia == null ? null : Number(d.precioReferencia),
  tratamientoIva: (d.tratamientoIva || 'SIN_DEFINIR') as TratamientoIva,
  reglasContables: Array.isArray(d.reglasContables) ? d.reglasContables.map(String) : [],
  unidadMedidaId: d.unidadMedidaId ? adminEntityId(d.unidadMedidaId) : '',
  codigoUnidadDian: String(d.codigoUnidadDian ?? ''),
  activo: d.estado === true,
});

export async function listarConceptosFacturacion(
  { page, limit, q, activo }: { page: number; limit: number; q?: string; activo?: boolean },
  signal?: AbortSignal,
): Promise<{ data: ConceptoFacturacion[]; total: number }> {
  const params = new URLSearchParams({ page: String(page), limit: String(limit) });
  if (q) params.set('q', q);
  if (activo !== undefined) params.set('estado', String(activo));
  const res = await apiFetch(`${BASE}?${params.toString()}`, { method: 'GET', signal, modulo: MODULO });
  const data = (Array.isArray(res?.data) ? res.data : []).map(aConcepto);
  return { data, total: Number(res?.total ?? data.length) };
}

export async function guardarConceptoFacturacion(id: string | null, datos: DatosConcepto): Promise<void> {
  // Dos llamadas explícitas: el manifiesto de APIs por vista lee método y ruta de cada una.
  if (id) await apiFetch(`${BASE}/${adminEntityIdForPath(id)}`, { method: 'PUT', body: datos, modulo: MODULO });
  else await apiFetch(BASE, { method: 'POST', body: datos, modulo: MODULO });
}

export async function cambiarEstadoConceptoFacturacion(id: string, activo: boolean): Promise<void> {
  await apiFetch(`${BASE}/${adminEntityIdForPath(id)}/estado`, { method: 'PATCH', body: { estado: activo }, modulo: MODULO });
}

/** Carga idempotente de los conceptos iniciales; el servidor responde cuántos creó y cuántos ya existían. */
export async function cargarConceptosIniciales(): Promise<string> {
  const res = await apiFetch(`${BASE}/iniciales`, { method: 'POST', body: {}, modulo: MODULO });
  const { creados = 0, existentes = 0 } = res?.data ?? {};
  return `Conceptos iniciales: ${creados} nuevos, ${existentes} ya existentes. Los nuevos quedan inactivos y sin tratamiento de IVA.`;
}

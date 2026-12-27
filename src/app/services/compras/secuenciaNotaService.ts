/**
 * Service de la secuencia de notas crédito/débito de compras (`/api/inventario/compras/notas/config/secuencias`).
 * Capa services: HTTP por `apiFetch`, mapeo del DTO y traducción de errores. Sin React.
 * EN: Purchase-note numbering settings service.
 */
import { apiFetch } from '@/app/services/api';
import { traducirErrorCompras } from './erroresComprasService';
import type { NaturalezaNota, SecuenciaNota } from '@/app/utils/compras/secuenciaNota';

const BASE = '/api/inventario/compras/notas/config/secuencias';
const MODULO = 'Notas de compra';

/** Mapea el DTO del backend a la vista. */
export function mapearSecuencia(dto: unknown): SecuenciaNota {
  const d = (dto && typeof dto === 'object' ? dto : {}) as Record<string, unknown>;
  const naturaleza: NaturalezaNota = d.naturaleza === 'DEBITO' ? 'DEBITO' : 'CREDITO';
  return {
    naturaleza,
    prefijo: typeof d.prefijo === 'string' ? d.prefijo : '',
    longitud: Number(d.longitud) || 6,
    parametrizada: Boolean(d.parametrizada),
    ultimoUsado: Number(d.ultimoUsado) || 0,
    siguiente: Number(d.siguiente) || 1,
    ejemplo: typeof d.ejemplo === 'string' ? d.ejemplo : '',
    actualizadoPorNombre: typeof d.actualizadoPorNombre === 'string' ? d.actualizadoPorNombre : '',
  };
}

/** Secuencias de crédito y débito. Endpoint: GET /api/inventario/compras/notas/config/secuencias */
export async function listarSecuenciasNota(signal?: AbortSignal): Promise<SecuenciaNota[]> {
  try {
    const resp = await apiFetch(BASE, { method: 'GET', signal, modulo: MODULO });
    return (Array.isArray(resp?.data) ? resp.data : []).map(mapearSecuencia);
  } catch (error) {
    throw traducirErrorCompras(error, 'No se pudieron cargar las secuencias de notas.');
  }
}

/** Guarda la secuencia de una naturaleza. Endpoint: PUT /api/inventario/compras/notas/config/secuencias/{naturaleza} */
export async function guardarSecuenciaNota(
  naturaleza: NaturalezaNota,
  cuerpo: { prefijo: string; longitud: number; continuarDesde?: number },
): Promise<SecuenciaNota> {
  try {
    const resp = await apiFetch(`${BASE}/${naturaleza}`, { method: 'PUT', body: cuerpo, modulo: MODULO });
    return mapearSecuencia(resp?.data);
  } catch (error) {
    throw traducirErrorCompras(error, 'No se pudo guardar la secuencia.');
  }
}

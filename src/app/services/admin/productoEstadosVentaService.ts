import { apiFetch } from '@/app/services/api';

export interface EstadosVentaProducto {
  relaciones: Array<{ id: string; estado: boolean }>;
  imagenes: Array<{ id: string; nombre: string; estado: boolean; principal: boolean; relacionId: string; url: string }>;
}
export interface CambioEstadosVenta {
  productoIds: string[];
  mediaIds?: string[];
  estadoRelacion?: boolean;
  estadoImagenes?: boolean;
}
/** API administrativa exclusiva de estados; no mezcla precio, reglas o carga de archivos. */
export async function consultarEstadosVentaProducto(id: string): Promise<EstadosVentaProducto> {
  const respuesta = await apiFetch(`/api/productos/admin/${id}/estados-venta`, { method: 'GET' });
  return respuesta.data;
}
export async function guardarEstadosVentaProducto(cambio: CambioEstadosVenta): Promise<{ relacionesActualizadas: number; imagenesActualizadas: number }> {
  const respuesta = await apiFetch('/api/productos/admin/estados-venta', { method: 'PUT', body: cambio });
  return respuesta.data;
}

import { isOpaqueDocumentId, normalizePublicIdForApi } from '@/app/utils/entityPublicId';
import type { GobernanzaFiltroTenantGlobalOpcion, GobernanzaFiltroUsuarioOpcion, GobernanzaModuloFiltrosVistaApi } from '@/app/types/gobernanza/support/gobernanzaModuloApiTypes';

/** Contrato minimo del destino; no depende de iconos ni componentes de la rejilla. */
export type ModuloConfigDestino = { slug: string; section: string; rutaId?: string | null; moduloId?: string | null; registradoEnBd?: boolean; filtrosVista?: GobernanzaModuloFiltrosVistaApi };
export const puedeAutorizarModuloConfig = (item: ModuloConfigDestino) => Boolean(item.registradoEnBd && item.rutaId);
export const puedeEliminarModuloConfig = (item: ModuloConfigDestino) => Boolean(item.moduloId || item.registradoEnBd);
export function normalizarIdFiltro(id: string | null | undefined): string {
  const norm = normalizePublicIdForApi(id);
  return isOpaqueDocumentId(norm) ? norm : '';
}
export function toCheckedMap(ids: string[]): Record<string, boolean> {
  return Object.fromEntries(ids.map(normalizarIdFiltro).filter(Boolean).map(id => [id, true]));
}
export const idsFromChecked = (map: Record<string, boolean>): string[] => Object.keys(map).filter(id => map[id]);
export function mergeTenantGlobales(listas: GobernanzaFiltroTenantGlobalOpcion[][]): GobernanzaFiltroTenantGlobalOpcion[] {
  const unicos = new Map<string, GobernanzaFiltroTenantGlobalOpcion>();
  for (const item of listas.flat()) if (item.iud && !unicos.has(item.iud)) unicos.set(item.iud, item);
  return [...unicos.values()].sort((a, b) => a.label.localeCompare(b.label));
}
export function mergeUsuarios(listas: GobernanzaFiltroUsuarioOpcion[][]): GobernanzaFiltroUsuarioOpcion[] {
  const unicos = new Map<string, GobernanzaFiltroUsuarioOpcion>();
  for (const item of listas.flat()) if (item.iud && !unicos.has(item.iud)) unicos.set(item.iud, item);
  return [...unicos.values()].sort((a, b) => a.nombre.localeCompare(b.nombre));
}

import type { GobernanzaModuloFiltrosVistaApi } from '@/app/types/gobernanza/support/gobernanzaModuloApiTypes';

/** Datos de dominio que consume el guardado; el registro visual se inyecta desde su propietario. */
export type DefinicionBotonCatalogo = {
  id: string; label: string; moduleId: string; moduleLabel: string;
  groupId: string; groupLabel: string; routePath: string; operation: string;
};

/** Construye el contrato API sin HTTP. Rechaza ruta, alcance o identificadores incompletos. */
export function construirCatalogoBotonesPayload({ rutaId, catalogo, seleccion, alcance, rolIds, rolGlobalIds }: {
  rutaId: string;
  catalogo: readonly DefinicionBotonCatalogo[];
  seleccion: ReadonlySet<string>;
  alcance: GobernanzaModuloFiltrosVistaApi;
  rolIds: string[];
  rolGlobalIds: string[];
}) {
  const ruta = rutaId.trim();
  if (!ruta) throw new Error('Selecciona una ruta formulario o subformulario.');
  if (alcance.tenantSuperAdminIds.length + alcance.tenantGlobalIds.length + alcance.usuarioIds.length + rolIds.length + rolGlobalIds.length === 0) {
    throw new Error('Selecciona al menos un tenant, usuario, rol o rol global antes de guardar los botones.');
  }
  const botonesCatalogo = catalogo.filter(item => seleccion.has(item.id)).map(item => ({
    buttonId: item.id, label: item.label, moduleId: item.moduleId, moduleLabel: item.moduleLabel,
    groupId: item.groupId, groupLabel: item.groupLabel, routePath: item.routePath, operation: item.operation,
    tenantSuperAdminIds: [...alcance.tenantSuperAdminIds], tenantGlobalIds: [...alcance.tenantGlobalIds],
    usuarioIds: [...alcance.usuarioIds], rolIds: [...rolIds], rolGlobalIds: [...rolGlobalIds], estado: true,
  }));
  if (botonesCatalogo.length === 0) throw new Error('Selecciona al menos un botón antes de guardar.');
  const ids = botonesCatalogo.map(item => item.buttonId);
  if (ids.some(id => !id)) throw new Error('Todos los botones seleccionados deben tener identificador.');
  if (new Set(ids).size !== ids.length) throw new Error('Los identificadores de botones no pueden estar duplicados.');
  return { rutaId: ruta, botonesCatalogo };
}

/** @module Construccion de los datos que se envian al guardar formularios por tenant. Funciones puras. */
import type { FormRow, InventarioFormulariosTenantModalProps, InventarioFormulariosTenantSavePayload } from '../inventarioFormulariosTenantModalTipos';

/** Una entrada del catalogo `modules` del modal. */
type InventarioModuloCatalogo = NonNullable<InventarioFormulariosTenantModalProps['modules']>[number];

/** Rutas y usuarios marcados; la asignacion es siempre por usuario. */
export const construirPayloadFormularios = (
  selectedRutas: Record<string, boolean>,
  selectedUsuarios: Record<string, boolean>,
  rows: FormRow[],
): InventarioFormulariosTenantSavePayload => {
  const rutaIds = Object.entries(selectedRutas).filter(([, v]) => v).map(([k]) => k);
  const usuarioIds = Object.entries(selectedUsuarios).filter(([, v]) => v).map(([k]) => k);
  const meta = new Map(rows.map((r) => [r.id, r]));
  const modoAsignacion: 'USUARIO' = 'USUARIO';
  return {
    modoAsignacion,
    habilitado: true,
    soloDios: false,
    tenantIds: [] as string[],
    usuarioIds,
    rutas: rutaIds.map((id) => {
      const r = meta.get(id);
      return {
        rutaId: id,
        path: r?.path || '',
        name: r?.name || '',
        tipoNodo: r?.tipoNodo || '',
      };
    }),
  };
};

/** Metadata de tarjeta a partir del modulo del catalogo. */
export const tarjetaConfigDeModulo = (modulo: InventarioModuloCatalogo) => ({
  tab: modulo.tab || null,
  moduloPath: modulo.path,
  tituloModulo: modulo.title,
  descripcionModulo: modulo.description || null,
});

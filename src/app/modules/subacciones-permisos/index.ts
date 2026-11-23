/**
 * Módulo Permisos por sub-acción (frontend).
 *
 * Parametriza por rol qué APIs concretas (sub-acciones que descubre el backend en `apiconsumosfrontend`)
 * quedan bloqueadas. Solo restringe dentro del techo vigente; nunca concede permisos nuevos.
 */
export { default as PermisosSubaccionesRolPage } from './pages/PermisosSubaccionesRolPage';
export { useSubaccionesPermisos } from './hooks/useSubaccionesPermisos';
export {
  listarRolesParametrizables,
  obtenerMatrizSubacciones,
  bloquearSubaccion,
  desbloquearSubaccion,
} from './api/subacciones.api';
export type {
  FuenteRol,
  MetodoHttp,
  EstadoSubaccion,
  RolParametrizable,
  SubaccionApi,
  FormularioSubacciones,
  MatrizSubacciones,
  ClaveSubaccion,
  FiltroEstadoSubaccion,
} from './types/subacciones.types';

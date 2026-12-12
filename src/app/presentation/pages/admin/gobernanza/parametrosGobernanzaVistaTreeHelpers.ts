/**
 * Árbol de rutas / agrupación de vistas (ParametrosGobernanza).
 *
 * Compatibilidad: la implementación vive (tipada) en `services/gobernanza/support/parametrosGobernanzaPureHelpers`;
 * este módulo conserva los nombres exportados para quien importe desde la carpeta de la pantalla.
 */
export {
  buildGroupedVistas,
  buildSuiteSummaryLabel,
  buildVistaLocationMap,
  collectAllNodes,
  collectFormularioLikeNodes,
  esNodoFormularioLike,
  getEntityId,
  getEntityLabel,
  getModuloNodes,
  getTipoNodoLabel,
  hasChildNodes,
} from '@/app/services/gobernanza/support/parametrosGobernanzaPureHelpers';

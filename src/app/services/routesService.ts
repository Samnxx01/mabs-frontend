/**
 * Fachada de la API de rutas. Cada responsabilidad vive en `./rutas/*` (y el perfil corporativo en `./perfil/*`);
 * aquí se conservan los exports públicos. Reexports nominales: el generador del manifiesto no sigue `export *`.
 */
export type {
  AccessTypeOption,
  AccessTypeResponse,
  AccessTypesResponse,
  AccionesResponse,
  AccionOption,
  AplicarCodigoTipoNodoResponse,
  CatalogoCodigoItem,
  CodigoNodoItem,
  CreateRouteDto,
  CreateRouteMenuTagDto,
  FormulariosOpcionesResponse,
  JerarquiaOpcionesCounterResponse,
  MigracionTipoNodoResult,
  PerfilCorporativoItem,
  PreviewRouteResponse,
  Route,
  RouteMenuTag,
  RouteMenuTagResponse,
  RouteMenuTagsResponse,
  RouteResponse,
  RoutesResponse,
  SincronizarJerarquiaCounterResult,
  TenantCorporativoOption,
  TenantGlobalOption,
  TipoNodoResponse,
  TipoNodoRuta,
  TiposNodoOpcionesResponse,
  TiposNodoResponse,
  UpdateRouteDto,
  UpdateRouteMenuTagDto,
  UsuarioOption,
} from './rutas/rutasApiTipos';
export {
  createRoute,
  deleteRoute,
  getAllRoutes,
  getFormulariosOpciones,
  getRouteById,
  previewRoute,
  toggleRouteStatus,
  updateRoute,
} from './rutas/rutasAdminService';
export {
  createRouteMenuTag,
  deleteRouteMenuTag,
  getRouteMenuTags,
  resolveCurrentRouteMenuTags,
  updateRouteMenuTag,
} from './rutas/menuTagsRutasService';
export {
  applyTipoNodoCodigo,
  createCatalogoCodigo,
  createTipoNodoRuta,
  deleteCatalogoCodigo,
  deleteTipoNodoRuta,
  getCatalogoCodigos,
  getPerfilesCorporativosParaCodigo,
  getTiposNodoCodigos,
  getTiposNodoRuta,
  getTiposNodoRutaOpciones,
  migrarTipoNodoRutas,
  updateTipoNodoRuta,
} from './rutas/tiposNodoRutaService';
export { getJerarquiaOpcionesFromCounter, migrarJerarquiaCounter, sincronizarJerarquiaCounter } from './rutas/jerarquiaRutasService';
export {
  createAccessType,
  deactivateAccessType,
  getAccessTypes,
  getAccionesCatalogo,
  updateAccessType,
} from './rutas/tiposAccesoRutaService';
export type {
  PerfilCorporativoScopeJwt,
  PerfilCorporativoScopeOpcion,
  PerfilCorporativoScopeResult,
} from './perfil/perfilCorporativoOpcionesService';
export {
  colectarTodasOpcionesPerfilCorporativo,
  fetchPerfilCorporativoDetallePorId,
  fetchPerfilesCorporativosCompletos,
  fetchPerfilesCorporativosScopeOpciones,
  perfilCorporativoCoincideId,
  PERFIL_CORPORATIVO_NUEVO_ID,
  resolvePerfilCorporativoApiId,
  resolvePerfilCorporativoScopeJwt,
} from './perfil/perfilCorporativoOpcionesService';

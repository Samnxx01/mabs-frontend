/** Contratos de la API de administración de rutas, menú-tags, tipos de nodo, tipos de acceso y acciones. */

export interface Route {
  iud: string;
  _id?: string;
  name: string;
  path: string;
  component: string;
  layout: string;
  icon: string | null;
  allowedRoles: Array<{ _id: string }>;
  estadoRuta: boolean;
  mostrarEnNavbarPublico?: boolean;
  mostrarEnSidebar?: boolean;
  mostrarEnMenuUsuario?: boolean;
  tiquetaNavb?: string | null;
  menuUsuarioLabel?: string | null;
  menuUsuarioOrder?: number;
  tipoNodo?: string | null;
  tipoNodoId?: string | null;
  padreId?: string | null | { _id?: string; iud?: string; name?: string };
  heredaDeRuta?: string | null | { _id?: string; iud?: string; name?: string };
  formulariosConfig?: {
    habilitado: boolean;
    modoAsignacion: 'TENANT' | 'USUARIO' | 'NINGUNO';
    tenantIds: string[];
    usuarioIds: string[];
    tenantAcciones?: Array<{ tenantId: string; acciones: string[] }>;
    soloDios: boolean;
  };
  order: number;
  fechaCreacionUsu: string;
  createdAt: string;
  updatedAt: string;
  permitidoPorHerencia?: boolean;
  cumpleJerarquiaHerencia?: boolean;
  puedeEditar?: boolean;
  puedeCambiarEstado?: boolean;
  puedeGestionarBaja?: boolean;
  accionBajaPermitida?: 'ELIMINAR' | 'DESACTIVAR' | 'NINGUNA' | string;
  accessType?:
    | string
    | { _id?: string; iud?: string; accessType?: string; layout?: string }
    | Array<string | { _id?: string; iud?: string; accessType?: string; layout?: string }>;
  acciones?:
    | string
    | { _id?: string; iud?: string; method?: string; etiquetas?: string }
    | Array<string | { _id?: string; iud?: string; method?: string; etiquetas?: string }>;
  accionesPublicas?: string[];
  accionesPrivadas?: string[];
}

export interface RouteMenuTag {
  iud: string;
  counterTagId?: string | null;
  secuenciaTag?: number;
  nombreTag: string;
  codigo: string;
  descripcion?: string | null;
  menuTipo: 'USER_DROPDOWN' | string;
  rutaId?: string;
  routePath: string;
  routeName: string;
  label: string;
  iconKey: string;
  order: number;
  estado: boolean;
  canView?: boolean;
  canInherit?: boolean;
  permitirSinTenant?: boolean;
  tenantSuperAdminId?: string | null;
  tenantSuperAdminIds?: string[];
  tenantGlobalId?: string | null;
  tenantGlobalIds?: string[];
  tenantCorporativoId?: string | null;
  ruta?: {
    iud: string;
    name: string;
    path: string;
    estadoRuta?: boolean;
    component?: string;
    layout?: string;
  } | null;
  createdAt?: string;
  updatedAt?: string;
  scope?: {
    tenantSuperAdminId?: string | null;
    tenantSuperAdminIds?: string[];
    tenantGlobalId?: string | null;
    tenantGlobalIds?: string[];
    tenantCorporativoId?: string | null;
  };
}

export interface RouteMenuTagsResponse {
  success: boolean;
  message?: string;
  total?: number;
  data: RouteMenuTag[];
}

export interface RouteMenuTagResponse {
  success: boolean;
  message?: string;
  data: RouteMenuTag;
}

export interface CreateRouteDto {
  name: string;
  order?: number;
  path: string;
  component?: string;
  layout: string;
  icon?: string;
  allowedRoles?: string[];
  isActive?: boolean;
  mostrarEnNavbarPublico?: boolean;
  mostrarEnSidebar?: boolean;
  mostrarEnMenuUsuario?: boolean;
  tiquetaNavb?: string | null;
  menuUsuarioLabel?: string | null;
  menuUsuarioOrder?: number;
  tipoNodo?: string;
  tipoNodoId?: string;
  padreId?: string | null;
  heredaDeRuta?: string | null;
  formulariosConfig?: {
    habilitado: boolean;
    modoAsignacion: 'TENANT' | 'USUARIO' | 'NINGUNO';
    tenantIds?: string[];
    usuarioIds?: string[];
    tenantAcciones?: Array<{ tenantId: string; acciones: string[] }>;
    soloDios?: boolean;
  };
  accessType?: string | string[];
  acciones?: string | string[];
}

export interface UpdateRouteDto {
  name?: string;
  path?: string;
  component?: string;
  layout?: string;
  icon?: string | null;
  allowedRoles?: string[];
  isActive?: boolean;
  mostrarEnNavbarPublico?: boolean;
  mostrarEnSidebar?: boolean;
  mostrarEnMenuUsuario?: boolean;
  tiquetaNavb?: string | null;
  menuUsuarioLabel?: string | null;
  menuUsuarioOrder?: number;
  tipoNodo?: string;
  tipoNodoId?: string;
  padreId?: string | null;
  heredaDeRuta?: string | null;
  formulariosConfig?: {
    habilitado: boolean;
    modoAsignacion: 'TENANT' | 'USUARIO' | 'NINGUNO';
    tenantIds?: string[];
    usuarioIds?: string[];
    tenantAcciones?: Array<{ tenantId: string; acciones: string[] }>;
    soloDios?: boolean;
  };
  accessType?: string | string[];
  acciones?: string | string[];
  estadoRuta?: boolean;
  order?: number;
}

export interface CreateRouteMenuTagDto {
  nombreTag: string;
  codigo?: string;
  descripcion?: string | null;
  menuTipo?: 'USER_DROPDOWN' | string;
  rutaId: string;
  label: string;
  iconKey?: string;
  order?: number;
  estado?: boolean;
  permitirSinTenant?: boolean;
  tenantSuperAdminId?: string | null;
  tenantSuperAdminIds?: string[];
  tenantGlobalIds?: string[];
  tenantCorporativoId?: string | null;
}

export interface UpdateRouteMenuTagDto {
  nombreTag?: string;
  codigo?: string;
  descripcion?: string | null;
  menuTipo?: 'USER_DROPDOWN' | string;
  rutaId?: string;
  label?: string;
  iconKey?: string;
  order?: number;
  estado?: boolean;
  permitirSinTenant?: boolean;
  tenantSuperAdminId?: string | null;
  tenantSuperAdminIds?: string[];
  tenantGlobalIds?: string[];
  tenantCorporativoId?: string | null;
}

export interface RoutesResponse {
  success: boolean;
  message: string;
  total: number;
  actorTipo?: string;
  sourceCollection?: string | null;
  toolbarPolicy?: {
    mode?: 'all' | 'consulta' | 'parametrizacion' | 'crear' | 'sin-acceso' | string;
    actionIds?: string[];
    rowActionIds?: string[];
    canList?: boolean;
    canCreate?: boolean;
    canManage?: boolean;
    canEdit?: boolean;
    canDelete?: boolean;
  } | null;
  data: Route[];
}

export interface RouteResponse {
  success: boolean;
  message: string;
  data: Route;
}

export interface PreviewRouteResponse {
  success: boolean;
  message?: string;
  data: {
    path: string;
    component: string;
    layout: string;
  };
}

export interface TenantCorporativoOption {
  iud: string;
  label: string;
  tenantGlobal: string;
  permitidoPorHerencia: boolean;
  accesoRestringido: boolean;
  accionesUso: string[];
  puedeEditarAcciones?: boolean;
}

export interface TenantGlobalOption {
  iud: string;
  label: string;
  permitidoPorHerencia: boolean;
  accesoRestringido: boolean;
  accionesUso: string[];
  tenantCorporativos: TenantCorporativoOption[];
  puedeEditarAcciones?: boolean;
}

export interface UsuarioOption {
  iud: string;
  nombre: string;
  correo: string;
  rol: string;
  tenantGlobal: string;
  tenantCorporativo: string;
  /** Presente en catalogos que filtran por jerarquia SA + corporativo (p. ej. inventario). */
  tenantSuperAdmin?: string;
}

export interface FormulariosOpcionesResponse {
  success: boolean;
  message: string;
  data: {
    tenantGlobales: TenantGlobalOption[];
    policy?: {
      esDios: boolean;
      esTenantSuperAdmin: boolean;
      puedeEditarAccionesTenant: boolean;
    };
    usuarios: UsuarioOption[];
  };
}

export interface TipoNodoRuta {
  iud: string;
  codigo: string;
  nombre: string;
  descripcion?: string;
  estado: boolean;
  order: number;
  codigoCatalogoId?: string;
}

export interface TiposNodoResponse {
  success: boolean;
  message: string;
  total?: number;
  data: TipoNodoRuta[];
}

export interface TiposNodoOpcionesResponse {
  success: boolean;
  message: string;
  total?: number;
  order: number;
  scopeConfiguracion?: string;
  usarSelect: boolean;
  usarDefault: boolean;
  data: TipoNodoRuta[];
}

export interface AplicarCodigoTipoNodoResponse {
  success: boolean;
  message: string;
  created: boolean;
  reused: boolean;
  data: {
    iud: string;
    codigo: string;
    scopeConfiguracion?: string;
    tenantCorporativoId?: string | null;
  };
}

export interface TipoNodoResponse {
  success: boolean;
  message: string;
  data: TipoNodoRuta;
}

export interface AccessTypeOption {
  _id?: string;
  iud?: string;
  accessType: 'PUBLIC' | 'PRIVATE' | string;
  layout?: string;
  estadoAcces?: boolean;
}

export interface AccessTypesResponse {
  success: boolean;
  message: string;
  total?: number;
  data: AccessTypeOption[];
}

export interface AccessTypeResponse {
  success?: boolean;
  message?: string;
  msg?: string;
  data: AccessTypeOption;
}

export interface AccionOption {
  _id: string;
  iud?: string;
  method: string;
  etiquetas?: string;
  path?: string;
  estadoAccion?: boolean;
}

export interface AccionesResponse {
  success: boolean;
  message?: string;
  total?: number;
  data: AccionOption[];
}

export interface JerarquiaOpcionesCounterResponse {
  success: boolean;
  message?: string;
  total: number;
  nivelOrder: number | 'all';
  padreRutaSeguridadId?: string | null;
  sourceCollection?: string;
  data: Route[];
  niveles?: Record<string, Route[]>;
}

export interface SincronizarJerarquiaCounterResult {
  scopeConfiguracion?: string;
  totalRutas?: number;
  procesadas?: number;
  creadas?: number;
  actualizadas?: number;
  sinCambios?: number;
  omitidas?: number;
  sinTipo?: number;
  relacionesActivas?: number;
  errores?: number;
  detalleErrores?: Array<{ rutaId: string; name: string; path: string; message: string }>;
  mensaje?: string;
}

export interface PerfilCorporativoItem {
  _id: string;
  iud?: string;
  razon_social?: string;
  titulo?: string;
  nit_ruc_rtn?: string;
  estado?: boolean;
}

export interface CodigoNodoItem {
  iud: string;
  codigo: string;
  scopeConfiguracion?: string;
  tenantCorporativoId?: string | null;
  perfilCorporativoId?: string | null;
}

export interface CatalogoCodigoItem {
  iud: string;
  codigo: string;
  tipoNodoRutaId: string | null;
  scopeConfiguracion: string;
  estado: boolean;
}

export interface MigracionTipoNodoResult {
  success: boolean;
  message: string;
  sinTipoNodo: number;
  yaCorrectas: number;
  actualizadas: number;
  sinCandidato: Array<{ path: string; tipoNodo: string }>;
  detalle: Array<{ path: string; tipoNodo: string; anteriorId: string | null; nuevoId: string; order: number }>;
}

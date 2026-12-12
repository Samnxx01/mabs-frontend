/**
 * Contratos de la autorización de formularios de inventario y de las tarjetas de configuración. Solo tipos.
 */

export type InventarioFormularioRutaOpcion = {
  id: string;
  name: string;
  path: string;
  tipoNodo: string;
  component?: string | null;
  formulariosConfig?: {
    habilitado?: boolean;
    modoAsignacion?: 'TENANT' | 'USUARIO' | 'NINGUNO' | string;
    tenantIds?: string[];
    usuarioIds?: string[];
    soloDios?: boolean;
  };
};

export type InventarioConfigTarjeta = {
  id: string;
  tenantSuperAdminId?: string | null;
  rutaId: string | null;
  tab?: string | null;
  moduloPath?: string | null;
  titulo: string;
  descripcion: string;
  path: string;
  iconKey?: string | null;
  orden: number;
  contenido?: Record<string, unknown>;
};

export type InventarioConfigTarjetaInput = {
  titulo?: string;
  descripcion?: string;
  path?: string;
  tab?: string | null;
  moduloPath?: string | null;
  iconKey?: string | null;
  orden?: number;
  rutaId?: string | null;
  contenido?: Record<string, unknown>;
};

/** Tenant global visible segun JWT o tenantSuperAdminId (DIOS). */
export type InventarioTenantGlobalOpcion = {
  iud: string;
  label: string;
  codigoJerarquia?: string | null;
};

/** tenantJerarquiaCounter con corporativo + tenantSuperAdmin (misma regla que jerarquia de usuarios). */
export type InventarioTenantSuperAdminOpcion = {
  iud: string;
  label: string;
  codigoJerarquia?: string | null;
  codigoPadre?: string | null;
  secuenciaJerarquia?: number | null;
  profundidad?: number;
};

export type InventarioJerarquiaSaCounterIndice = {
  tenantSuperAdminId: string;
  codigoJerarquia?: string | null;
  codigoPadre?: string | null;
  secuenciaJerarquia?: number | null;
  corporativoId?: string | null;
};

export type InventarioFormulariosAutorizacionPolicy = {
  esDios?: boolean;
  esTenantSuperAdmin?: boolean;
  puedeEditarAccionesTenant?: boolean;
};

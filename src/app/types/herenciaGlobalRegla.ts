export interface TenantGlobalOpcion {
  id: string;
  label: string;
}

export interface VistaCatalogo {
  id: string;
  name?: string;
  path?: string;
}

export interface AccionCatalogo {
  id: string;
  method: string;
  etiquetas?: unknown;
}

export interface AsignacionUsuario {
  id: string;
  vistas: string[];
  acciones: string[];
  fechaAsignacion?: string | null;
}

export interface UsuarioTenantGlobal {
  id: string;
  correo: string;
  nombre?: string | null;
  rol?: string | null;
  asignacion: AsignacionUsuario | null;
}

export interface CatalogoHerenciaGlobal {
  tenantGlobal: string;
  reglaGlobal: { total: number; referenciaId: string | null };
  /** Marco por tenant: aplica a todos los usuarios del TG sin herencia propia. */
  tenantAsignacion: AsignacionUsuario | null;
  vistas: VistaCatalogo[];
  acciones: AccionCatalogo[];
  usuarios: UsuarioTenantGlobal[];
}


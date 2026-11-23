

/** Tipos, constantes y utilidades de GestionPersonas, separados del componente y de su hook. */
export type TenantActor = {
  rol: string;
  tenantSuperAdminId: string | null;
  tenantGlobalId: string | null;
  tenantCorporativoId: string | null;
};


export type SelectOption = { id: string; label: string };


export type TenantGlobalOption = SelectOption & { tenantSuperAdminId?: string };

export type TenantCorpOption = SelectOption & { tenantGlobalId: string };


export type CatalogoData = {
  tiposDocumento: SelectOption[];
  generos: SelectOption[];
  nacionalidades: SelectOption[];
  prefijos: SelectOption[];
};


export type PersonaForm = {
  // Datos personales
  nombre: string;
  apellido: string;
  tipoDocumento: string;
  numeroDocumento: string;
  genero: string;
  nacionalidad: string;
  fechaNacimiento: string;
  // Contacto
  prefijo: string;
  telefono: string;
  correo: string;
  // Asignación Tenant
  tenantGlobal: string;
  tenantCorporativo: string;
  // Acceso
  password: string;
};


export type PersonaListItem = {
  _id: string;
  correo: string;
  estado: boolean;
  tenantCorporativoId?: string;
  perfil?: {
    nombre_cliente?: string;
    apellido?: string;
    documentoIntentidad?: string;
    telefono?: string;
  };
};


export const EMPTY_FORM: PersonaForm = {
  nombre: '',
  apellido: '',
  tipoDocumento: '',
  numeroDocumento: '',
  genero: '',
  nacionalidad: '',
  fechaNacimiento: '',
  prefijo: '',
  telefono: '',
  correo: '',
  tenantGlobal: '',
  tenantCorporativo: '',
  password: '',
};

// ─── Helpers ─────────────────────────────────────────────────────────────────

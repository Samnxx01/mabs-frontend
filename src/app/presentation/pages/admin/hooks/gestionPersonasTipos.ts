import type { DatosPersonalesUsuario } from '@/app/services/datosPersonalesUsuario';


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
  rol?: string;
  /** Datos de contacto e identificación: llegan solo si el backend autoriza al actor. */
  datosPersonales?: DatosPersonalesUsuario | null;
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

/** Respuesta del servicio de selects de creación de usuario: solo se lee el actor del JWT. */
export type RespuestaSelectsActor = {
  data?: {
    actor?: {
      rol?: string;
      tenantSuperAdminId?: string | null;
      tenantGlobalId?: string | null;
      tenantCorporativoId?: string | null;
    };
  };
};

/** Fila de tenant global o corporativo tal como la devuelven los listados (campos opcionales: la API es laxa). */
export type FilaTenantListado = {
  id?: string;
  _id?: string;
  label?: string;
  rol?: string;
  name?: string;
  nombre?: string;
  tenantSuperAdminId?: string | null;
  tenantGlobalId?: string | null;
  tenantGlobal?: { _id?: string } | string | null;
};

/** Id del tenant global de una fila: el campo llega como objeto poblado (`_id`), como id suelto o en `tenantGlobalId`. */
export const tenantGlobalDeFila = (fila: FilaTenantListado): string => String(
  (typeof fila?.tenantGlobal === 'object' && fila.tenantGlobal ? fila.tenantGlobal._id : undefined) || fila?.tenantGlobal || fila?.tenantGlobalId || '',
).trim();

/** Respuesta de listados de tenants: la lista llega bajo una de varias claves según el endpoint. */
export type RespuestaListadoTenants = {
  tenants?: FilaTenantListado[];
  data?: FilaTenantListado[];
  tenantGlobales?: FilaTenantListado[];
  items?: FilaTenantListado[];
};

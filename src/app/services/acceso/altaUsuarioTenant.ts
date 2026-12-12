/**
 * Payloads y reglas puras de las altas de usuario Tenant Global y Tenant SuperAdmin.
 * Sin dependencias de ejecución: los ids llegan ya normalizados.
 */
import type {
  CreateUsuarioGlobalData,
  CreateUsuarioSuperAdminData,
  TenantGlobalInfo,
  TenantGlobalRegistroItem,
} from '@/app/services/tenantUsuariosService';

/** Datos personales comunes a las altas. */
export interface DatosPersonalesAlta {
  correo: string;
  password: string;
  nombre: string;
  apellido: string;
  cc: string;
  telefono: string;
  direccion: string;
  rh: string;
  fecha_nacimiento: string;
}

/** Borrador del alta de usuario Tenant Global. */
export interface FormularioUsuarioGlobal extends DatosPersonalesAlta {
  tenantGlobalId: string;
}

/** Borrador del alta de usuario SuperAdmin. */
export interface FormularioUsuarioSuperAdmin extends DatosPersonalesAlta {
  tenantSuperAdminId: string;
  canReferir: boolean;
}

/** Datos personales en blanco. */
const DATOS_PERSONALES_VACIOS: DatosPersonalesAlta = {
  correo: '',
  password: '',
  nombre: '',
  apellido: '',
  cc: '',
  telefono: '',
  direccion: '',
  rh: '',
  fecha_nacimiento: '',
};

export const FORMULARIO_USUARIO_GLOBAL_VACIO: FormularioUsuarioGlobal = {
  tenantGlobalId: '',
  ...DATOS_PERSONALES_VACIOS,
};

export const FORMULARIO_USUARIO_SUPERADMIN_VACIO: FormularioUsuarioSuperAdmin = {
  tenantSuperAdminId: '',
  ...DATOS_PERSONALES_VACIOS,
  canReferir: true,
};

/** Copia solo los datos personales del borrador. */
const datosPersonales = (form: DatosPersonalesAlta): DatosPersonalesAlta => ({
  correo: form.correo,
  password: form.password,
  nombre: form.nombre,
  apellido: form.apellido,
  cc: form.cc,
  telefono: form.telefono,
  direccion: form.direccion,
  rh: form.rh,
  fecha_nacimiento: form.fecha_nacimiento,
});

/** Cuerpo del alta Tenant Global; el destino se añade aparte según el alcance. */
export const construirAltaUsuarioGlobal = (form: FormularioUsuarioGlobal): CreateUsuarioGlobalData => ({
  ...datosPersonales(form),
});

/** Cuerpo del alta SuperAdmin; el destino se añade aparte. */
export const construirAltaUsuarioSuperAdmin = (form: FormularioUsuarioSuperAdmin): CreateUsuarioSuperAdminData => ({
  ...datosPersonales(form),
  canReferir: form.canReferir,
});

/** Aviso cuando no se puede enviar el alta SuperAdmin por falta de tenant destino. */
export const mensajeSinTenantDestino = (
  cargando: boolean,
  totalTenants: number,
  token: string | null | undefined,
): string => {
  if (cargando) return 'Espera a que carguen los tenants activos.';
  if (totalTenants !== 0) return 'Selecciona el tenant SuperAdmin (corporativo asociado) donde se creará el usuario.';
  return !token
    ? 'No hay tenants SuperAdmin con registro público habilitado (estadoPublico).'
    : 'No hay tenants SuperAdmin activos disponibles.';
};

/** Mensaje de un error del API sin el prefijo `[código]`. */
export const mensajeErrorApi = (err: unknown, fallback: string): string => {
  const raw = String((err as Error)?.message || fallback).trim();
  return raw.replace(/^\[\d{3}\]\s*/, '').trim() || fallback;
};

/** Id del tenant SuperAdmin declarado en el payload del JWT; vacío si no se puede leer. */
export const tenantSuperAdminIdDesdeToken = (token: string | null | undefined): string => {
  if (!token) return '';
  try {
    const [, payloadBase64] = token.split('.');
    if (!payloadBase64) return '';
    const normalized = payloadBase64.replace(/-/g, '+').replace(/_/g, '/');
    const padded = normalized.padEnd(normalized.length + (4 - normalized.length % 4) % 4, '=');
    const payload = JSON.parse(globalThis.atob(padded));
    return String(
      payload?.auth?.tenantScope?.tenantSuperAdminId ||
      payload?.tenantScope?.tenantSuperAdminId ||
      ''
    ).trim();
  } catch {
    return '';
  }
};

/**
 * Rama pedida en la URL del registro público (`bajoTenantSuperAdminId` o `tenantSuperAdminId`).
 * @param busqueda `location.search`.
 */
export const tenantSuperAdminDesdeUrl = (busqueda: string): string | null => {
  const params = new URLSearchParams(busqueda);
  return params.get('bajoTenantSuperAdminId') || params.get('tenantSuperAdminId');
};

/**
 * Etiqueta de un Tenant Global según venga de la lista del panel (con sesión) o del registro público.
 * @param tg Tenant.
 * @param id Id público, usado como último respaldo.
 * @param conSesion Origen de la lista.
 */
export const etiquetaTenantGlobal = (
  tg: TenantGlobalInfo | TenantGlobalRegistroItem,
  id: string,
  conSesion: boolean,
): string => {
  const labelRaw = conSesion
    ? (tg as TenantGlobalInfo).razon_social
      ?? (tg as TenantGlobalInfo).titulo
      ?? id
    : (tg as TenantGlobalRegistroItem).coporativo?.razon_social
      ?? (tg as TenantGlobalRegistroItem).coporativo?.titulo
      ?? (tg as TenantGlobalRegistroItem).codigoJerarquia
      ?? id;
  const codigo = tg.codigoJerarquia;
  return codigo ? `${codigo} · ${labelRaw}` : labelRaw;
};

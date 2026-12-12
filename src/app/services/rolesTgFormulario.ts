/**
 * Tipos y utilidades puras del formulario de roles de alcance Tenant Global (TG).
 */
import { resolveEntityPublicId, type EntityRef } from '@/app/utils/entityPublicId';

/** Rol global tal como llega del catálogo. */
export interface RolGlobalTg {
  iud?: string;
  _id?: string;
  codigo: string;
  nombre: string;
  descripcion?: string;
  tipoAlcance: string;
  nivel: number;
  rolPadre?: RolGlobalTg | string | null;
  tenantSuperAdminPadre?: { iud?: string; _id?: string } | string | null;
  esSistema: boolean;
  asignable: boolean;
  estado: boolean;
}

/** TenantSuperAdmin que puede ser padre de un rol TG. */
export interface TenantSuperAdminPadre {
  id: string;
  tenantSuperAdminId: string;
  codigoJerarquia?: string | null;
  rolId?: string | null;
  rolNombre?: string | null;
  corporativoNombre?: string | null;
}

/** Borrador del formulario; `id` vacío significa alta. */
export interface FormularioRolTg {
  id: string;
  codigo: string;
  nombre: string;
  descripcion: string;
  rolPadre: string;
  asignable: boolean;
  estado: boolean;
}

/** Formulario en blanco. */
export const FORMULARIO_ROL_TG_VACIO: FormularioRolTg = {
  id: '', codigo: '', nombre: '', descripcion: '', rolPadre: '', asignable: true, estado: true,
};

/** Id público de una referencia poblada; una referencia en texto o ausente devuelve vacío. */
export const idReferenciaRol = (value: unknown): string =>
  typeof value === 'object' ? resolveEntityPublicId(value as EntityRef) : '';

/** Carga un rol existente en el formulario. */
export const formularioDesdeRolTg = (rol: RolGlobalTg): FormularioRolTg => ({
  id: idReferenciaRol(rol),
  codigo: rol.codigo,
  nombre: rol.nombre,
  descripcion: rol.descripcion || '',
  rolPadre: idReferenciaRol(rol.tenantSuperAdminPadre),
  asignable: rol.asignable,
  estado: rol.estado,
});

/** Mensaje de error si faltan datos obligatorios; `null` si el formulario es válido. */
export const validarFormularioRolTg = (form: FormularioRolTg): string | null =>
  !form.codigo.trim() || !form.nombre.trim() || !form.rolPadre
    ? 'Código, nombre y rol padre SA son obligatorios'
    : null;

/** Cuerpo de la petición de alta o edición. */
export const construirPayloadRolTg = (form: FormularioRolTg): Record<string, unknown> => ({
  codigo: form.codigo,
  nombre: form.nombre,
  descripcion: form.descripcion,
  tipoAlcance: 'TENANT_GLOBAL',
  tenantSuperAdminPadre: form.rolPadre,
  esSistema: false,
  asignable: form.asignable,
  estado: form.estado,
});

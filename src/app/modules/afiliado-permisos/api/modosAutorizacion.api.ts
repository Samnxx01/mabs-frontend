import { apiFetch } from '@/app/services/api';

const API_ROOT = import.meta.env.VITE_API_BASE_URL ?? '/api';
const BASE = `${API_ROOT}/seguridad/modos-autorizacion-rol`;

export type ComportamientoModo = 'MARCO_AFILIADO' | 'TENANT_HERENCIA' | 'ROL_DIRECTO';

export const COMPORTAMIENTOS: Array<{ value: ComportamientoModo; label: string; ayuda: string }> = [
  { value: 'MARCO_AFILIADO', label: 'Marco afiliado', ayuda: 'Sujeto al techo de permisos por rol (vistas y acciones del marco).' },
  { value: 'TENANT_HERENCIA', label: 'Herencia del tenant', ayuda: 'Permisos heredados de la jerarquía de tenants.' },
  { value: 'ROL_DIRECTO', label: 'Rol directo', ayuda: 'Solo las acciones asignadas directamente al rol.' },
];

export interface ModoAutorizacion {
  iud: string | null;
  clave: string;
  etiqueta: string;
  descripcion?: string;
  comportamiento: ComportamientoModo;
  orden?: number;
  sistema?: boolean;
  activo: boolean;
}

export interface RolConModo {
  iud: string;
  rol: string;
  tenantCorporativo: string | null;
  modoAutorizacion: string | null;
}

export interface ModosAutorizacionResponse {
  items: ModoAutorizacion[];
  roles: RolConModo[];
}

export type ModoPayload = Partial<Pick<ModoAutorizacion, 'clave' | 'etiqueta' | 'descripcion' | 'comportamiento' | 'orden' | 'activo'>>;

export const listarModosAutorizacion = async (): Promise<ModosAutorizacionResponse> => {
  const res = await apiFetch(BASE, { method: 'GET', useAuth: true });
  return { items: res?.items ?? [], roles: res?.roles ?? [] };
};

export const crearModoAutorizacion = (payload: ModoPayload) =>
  apiFetch(BASE, { method: 'POST', useAuth: true, body: payload });

export const actualizarModoAutorizacion = (id: string, payload: ModoPayload) =>
  apiFetch(`${BASE}/${encodeURIComponent(id)}`, { method: 'PUT', useAuth: true, body: payload });

export const asignarModoARol = (rolCorporativoId: string, clave: string) =>
  apiFetch(`${BASE}/rol/${encodeURIComponent(rolCorporativoId)}`, {
    method: 'PUT',
    useAuth: true,
    body: { clave },
  });

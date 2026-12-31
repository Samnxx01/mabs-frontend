/**
 * Empresa elegida por el super usuario en «Parametrización de cajas». Adaptador de transporte: guarda el id elegido y
 * lo envía en la cabecera `x-mabs-tenant-objetivo` desde los servicios de cajas, sucursales y alta de caja POS.
 * El backend decide si se permite (solo DIOS y empresa activa); para los demás no se envía nada y rige el JWT.
 * La pantalla lo limpia al desmontarse, así no queda pegado a otras vistas ni a otra sesión.
 * EN: Holds the DIOS-selected company for cash settings and builds the request header.
 */
import { apiFetch } from './api';

export interface EmpresaCajas { id: string; nombre: string }
export interface EmpresasCajas { disponible: boolean; tenantActual: string; tenants: EmpresaCajas[] }

let tenantObjetivo: string | null = null;

/** Fija la empresa elegida; null vuelve al tenant del JWT. */
export const fijarTenantObjetivoCajas = (id: string | null) => { tenantObjetivo = id || null; };

/** Cabecera a enviar: vacía si no hay empresa elegida. */
export const cabeceraTenantObjetivoCajas = (): Record<string, string> =>
  (tenantObjetivo ? { 'x-mabs-tenant-objetivo': tenantObjetivo } : {});

/** Empresas elegibles. Solo el super usuario recibe la lista (`disponible: true`). */
export const listarEmpresasCajas = async (): Promise<EmpresasCajas> => {
  const r = await apiFetch('/api/cajas/tenants-objetivo', { method: 'GET' });
  return (r?.data as EmpresasCajas) ?? { disponible: false, tenantActual: '', tenants: [] };
};

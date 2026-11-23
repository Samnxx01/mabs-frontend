import { apiFetch } from '@/app/services/api';
import type {
  ClaveSubaccion,
  FuenteRol,
  MatrizSubacciones,
  RolParametrizable,
} from '../types/subacciones.types';

const API_ROOT = import.meta.env.VITE_API_BASE_URL ?? '/api';
const BASE = `${API_ROOT}/seguridad/subacciones`;

/** Respuesta común del backend: `{ ok, data }` o `{ ok: false, msg }`. */
interface RespuestaApi<T> {
  ok?: boolean;
  msg?: string;
  data?: T;
}

/**
 * Lista los roles activos de una fuente para elegir a cuál parametrizar.
 * Solo el super usuario puede usar este endpoint.
 */
export const listarRolesParametrizables = async (fuente: FuenteRol, incluirInactivos = false): Promise<RolParametrizable[]> => {
  const res: RespuestaApi<RolParametrizable[]> = await apiFetch(
    `${BASE}/roles?fuente=${encodeURIComponent(fuente)}&detalle=true&incluirInactivos=${incluirInactivos}`,
    { method: 'GET', useAuth: true },
  );
  return res?.data ?? [];
};

/**
 * Matriz de sub-acciones de un rol: formularios con sus APIs y el estado de cada una.
 * Solo lectura; solo el super usuario puede usar este endpoint.
 */
export const obtenerMatrizSubacciones = async (
  rolId: string,
  fuente: FuenteRol,
): Promise<MatrizSubacciones> => {
  const res: RespuestaApi<MatrizSubacciones> = await apiFetch(
    `${BASE}/roles/${encodeURIComponent(rolId)}/matriz?fuente=${encodeURIComponent(fuente)}&relaciones=true`,
    { method: 'GET', useAuth: true },
  );
  if (!res?.data) throw new Error(res?.msg || 'No se pudo cargar la matriz de sub-acciones.');
  return res.data;
};

/** Bloquea una API (sub-acción) al rol. Si ya estaba bloqueada, actualiza la regla. */
export const bloquearSubaccion = (
  rolId: string,
  clave: ClaveSubaccion,
  motivo?: string,
): Promise<RespuestaApi<unknown>> =>
  apiFetch(`${BASE}/roles/${encodeURIComponent(rolId)}/bloqueos`, {
    method: 'PUT',
    useAuth: true,
    body: { ...clave, ...(motivo ? { motivo } : {}) },
  });

/**
 * Quita el bloqueo de una API: el rol vuelve a heredar el permiso. Los datos viajan en la query porque un
 * DELETE con cuerpo no es fiable en todos los clientes.
 */
export const desbloquearSubaccion = (
  rolId: string,
  clave: ClaveSubaccion,
): Promise<RespuestaApi<unknown>> => {
  const query = new URLSearchParams({ fuente: clave.fuente, path: clave.path, method: clave.method });
  return apiFetch(`${BASE}/roles/${encodeURIComponent(rolId)}/bloqueos?${query.toString()}`, {
    method: 'DELETE',
    useAuth: true,
  });
};

/** Retira bloqueos de todas las APIs del rol, manteniendo acciones y techo de permisos. */
export const permitirTodasSubacciones = async (rolId: string, fuente: FuenteRol): Promise<{ eliminadas: number }> => {
  const query = new URLSearchParams({ fuente, todos: 'true' });
  const res: RespuestaApi<{ eliminadas: number }> = await apiFetch(BASE + '/roles/' + encodeURIComponent(rolId) + '/bloqueos?' + query, { method: 'DELETE', useAuth: true });
  if (!res?.data) throw new Error(res?.msg || 'No se pudieron retirar los bloqueos.');
  return res.data;
};
/** Mapa completo de las tres fuentes, incluidos sus roles inactivos. */
export const obtenerMapaRoles = async (): Promise<RolParametrizable[]> => {
  const fuentes: FuenteRol[] = ['roles', 'rolesGlobales', 'rolesCorporativos'];
  return (await Promise.all(fuentes.map(fuente => listarRolesParametrizables(fuente, true)))).flat();
};

/**
 * Dominios (`apisdominios`) que se pueden relacionar con una regla. El backend los acota al tenant del JWT y entrega
 * el valor ofuscado a quien no es DIOS raíz.
 */
import { apiFetch } from './api';
import type { DominioSeleccionable } from './gobernanza/formulario/dominiosRegla';

type FilaApi = {
  _id?: string;
  iud?: string;
  etiquetas?: string;
  dominio?: string;
  estadoDominio?: boolean;
  delTenant?: boolean;
};

export async function listarDominiosDeRegla(): Promise<DominioSeleccionable[]> {
  const res = await apiFetch('/api/config/tenant/reglas/dominios-disponibles', { method: 'GET' });
  const filas: FilaApi[] = Array.isArray(res?.data) ? res.data : [];
  return filas
    .map((fila) => ({
      id: String(fila.iud || fila._id || '').trim(),
      etiqueta: String(fila.etiquetas || ''),
      dominio: String(fila.dominio || ''),
      activo: fila.estadoDominio !== false,
      delTenant: fila.delTenant === true,
    }))
    .filter((fila) => fila.id);
}

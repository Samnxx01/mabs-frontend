import type { AccessTypeOption, TipoNodoRuta } from '@/app/services/routesService';
import { normalizeMongoId } from '@/app/utils/normalizeMongoId';

/**
 * Suite (orden 1) y módulo (orden 2) nacen con el acceso PRIVATE de layout PRIVATELAYOUT (o el primer PRIVATE activo).
 * El backend aplica la misma regla; aquí solo se refleja en el formulario. Otros niveles se devuelven sin cambios.
 */
export function conAccesoDeContenedor<T extends { tipoNodoId: string; accessType: string[] }>(
  form: T, tipos: TipoNodoRuta[], accesos: AccessTypeOption[],
): T {
  const tipo = tipos.find((item) => normalizeMongoId(item) === form.tipoNodoId);
  if (!tipo || tipo.order > 2) return form;
  const privados = accesos.filter((item) => item.accessType === 'PRIVATE' && item.estadoAcces !== false);
  const elegido = privados.find((item) => String(item.layout || '').trim().toUpperCase() === 'PRIVATELAYOUT') ?? privados[0];
  return elegido ? { ...form, accessType: [normalizeMongoId(elegido)] } : form;
}

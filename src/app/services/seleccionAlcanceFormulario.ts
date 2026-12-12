import type { AlcanceFormulario, TenantFormularioOpcion } from './alcanceFormularioService';

/** Normaliza el alcance visible sin mutar el formulario ni incluir opciones inexistentes. */
export function vistaSeleccionAlcance(value: AlcanceFormulario, predeterminado: string, opciones: TenantFormularioOpcion[]) {
  const propietario = value.tenantPropietarioId || predeterminado;
  const seleccionados = new Set([propietario, ...(value.tenantIds || [])]);
  return { propietario, propietarioDisponible: opciones.some(opcion => opcion.tenantId === propietario),
    filas: opciones.map(opcion => ({ ...opcion, checked: seleccionados.has(opcion.tenantId),
      esPropietario: opcion.tenantId === propietario })) };
}

/** Cambiar de propietario mantiene los destinatarios explicitamente elegidos. */
export function cambiarPropietarioAlcance(value: AlcanceFormulario, propietario: string): AlcanceFormulario {
  return { tenantPropietarioId: propietario, tenantIds: [...new Set([...(value.tenantIds || []), propietario])].filter(Boolean) };
}

/** El propietario nunca puede desmarcarse como destinatario. */
export function marcarDestinoAlcance(value: AlcanceFormulario, propietario: string, tenantId: string, marcado: boolean): AlcanceFormulario {
  const destinos = new Set([propietario, ...(value.tenantIds || [])]);
  if (marcado) destinos.add(tenantId); else if (tenantId !== propietario) destinos.delete(tenantId);
  return { tenantPropietarioId: propietario, tenantIds: [...destinos].filter(Boolean) };
}

/** Solo una capacidad acreditada por el backend habilita campos de parametrizacion en la escritura. */
export function prepararPayloadAlcance<T extends AlcanceFormulario & { tenantId?: string }>(value: T, capacidad: { puedeParametrizar: boolean; tenantId: string }): T {
  const { tenantPropietarioId, tenantIds, ...resto } = value;
  if (!capacidad.puedeParametrizar) return resto as T;
  return { ...resto, tenantPropietarioId: tenantPropietarioId || value.tenantId || capacidad.tenantId,
    tenantIds: tenantIds || [] } as T;
}

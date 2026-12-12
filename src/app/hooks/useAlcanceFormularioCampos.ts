import type { AlcanceFormulario, TenantFormularioOpcion } from '@/app/services/alcanceFormularioService';
import { vistaSeleccionAlcance, cambiarPropietarioAlcance, marcarDestinoAlcance } from '@/app/services/seleccionAlcanceFormulario';

/** Adaptador entre eventos del selector y reglas puras; la presentacion solo recibe valores y acciones. */
export function useAlcanceFormularioCampos(value: AlcanceFormulario, predeterminado: string,
  opciones: TenantFormularioOpcion[], onChange: (value: AlcanceFormulario) => void) {
  const vista = vistaSeleccionAlcance(value, predeterminado, opciones);
  return { ...vista,
    cambiarPropietario: (propietario: string) => onChange(cambiarPropietarioAlcance(value, propietario)),
    marcarDestino: (tenantId: string, marcado: boolean) => onChange(marcarDestinoAlcance(value, vista.propietario, tenantId, marcado)),
  };
}

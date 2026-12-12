import { useEventoRealtime } from '@/app/realtime/useEventoRealtime';
import type { CuentaBancariaFormProps } from '@/app/types/perfil/cuentaBancaria';
import { useCuentaBancariaForm } from './useCuentaBancariaForm';

/**
 * `useCuentaBancariaForm` suscrito a las señales de las cuentas propias y de los tipos de documento.
 * El borrador del formulario no se toca.
 * @param props Las mismas de `useCuentaBancariaForm`.
 * @returns Lo mismo que `useCuentaBancariaForm`.
 */
export function useCuentaBancariaFormEnVivo(props: CuentaBancariaFormProps) {
  const formulario = useCuentaBancariaForm(props);
  useEventoRealtime('cuentasBancarias', () => { void formulario.recargarCuentas(); });
  useEventoRealtime('catalogosPerfil', () => { void formulario.recargarTiposDocumento(); });
  return formulario;
}

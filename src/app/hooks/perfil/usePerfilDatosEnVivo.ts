import { useEventoRealtime } from '@/app/realtime/useEventoRealtime';
import { usePerfilDatos } from './usePerfilDatos';

/**
 * `usePerfilDatos` suscrito a las señales de la cuenta: perfil y dirección se releen en silencio.
 * @param opciones Las mismas de `usePerfilDatos`.
 * @returns Lo mismo que `usePerfilDatos`.
 */
export function usePerfilDatosEnVivo(opciones: Parameters<typeof usePerfilDatos>[0]) {
  const datos = usePerfilDatos(opciones);
  useEventoRealtime('perfilCliente', () => { void datos.refrescarPerfil(); });
  useEventoRealtime('direccionPerfil', () => { void datos.refrescarDireccion(); });
  return datos;
}

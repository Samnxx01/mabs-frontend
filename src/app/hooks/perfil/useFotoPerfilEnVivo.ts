import { useEventoRealtime } from '@/app/realtime/useEventoRealtime';
import { useFotoPerfil } from './useFotoPerfil';

/**
 * `useFotoPerfil` suscrito a la señal de foto de perfil (cambio hecho desde otra pestaña o equipo).
 * @param opciones Las mismas de `useFotoPerfil`.
 * @returns Lo mismo que `useFotoPerfil`.
 */
export function useFotoPerfilEnVivo(opciones: Parameters<typeof useFotoPerfil>[0]) {
  const foto = useFotoPerfil(opciones);
  useEventoRealtime('imagenPerfil', () => { void foto.recargarFoto(); });
  return foto;
}

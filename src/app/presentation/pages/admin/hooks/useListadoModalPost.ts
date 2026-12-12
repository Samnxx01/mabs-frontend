import { useListadoPaginado, type PaginaServidor } from '@/app/hooks/useListadoPaginado';
import { useContenidoPublicoEnVivo } from '@/app/realtime/contenidoPublicoRealtime';

/**
 * Listado paginado de publicaciones y ventanas de inicio que se relee en silencio cuando otro cambio
 * del admin las modifica. No toca los formularios ni los diálogos de quien lo usa.
 * @param consultar Consulta de una página al servidor.
 * @param opciones Las mismas de `useListadoPaginado`.
 * @returns Lo mismo que `useListadoPaginado`.
 */
export function useListadoModalPost<T>(
    consultar: (page: number, limit: number) => Promise<PaginaServidor<T>>,
    opciones: Parameters<typeof useListadoPaginado<T>>[1],
) {
    const listado = useListadoPaginado<T>(consultar, opciones);
    useContenidoPublicoEnVivo('modal-post', listado.recargarSilencioso);
    return listado;
}

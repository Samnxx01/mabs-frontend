/**
 * Lista paginada de usuarios CLIENTE/INVITADO para «Techo permisos afiliado»: búsqueda en backend (vuelve a la página 1) y
 * refresco por socket conservando página y búsqueda. Solo lectura: no sincroniza nada.
 * EN: Paged client/guest list with server search and socket refresh; read-only.
 */
import { useMemo, useState } from 'react';
import { useListadoPaginado } from '@/app/hooks/useListadoPaginado';
import { useUsuariosAfiliadosRealtime } from '@/app/realtime/useUsuariosAfiliadosRealtime';
import { columnasPersonales } from '@/app/services/datosPersonalesUsuario';
import { listarUsuariosAfiliado, type UsuarioAfiliado } from '../api/usuariosAfiliado.api';

const ETIQUETA_SINCRONIZACION = {
    SINCRONIZADO: 'Sincronizado',
    PENDIENTE: 'Pendiente',
    SIN_TECHO: 'Sin techo activo',
} as const;

export function useUsuariosAfiliado() {
    const [busqueda, setBusqueda] = useState('');
    const q = busqueda.trim();
    const listado = useListadoPaginado<UsuarioAfiliado>(
        (page, limit) => listarUsuariosAfiliado(page, limit, q),
        { clave: q, tamano: 25, esperaMs: 350 },
    );
    useUsuariosAfiliadosRealtime(listado.recargar);

    const filas = useMemo(() => listado.filas.map((u) => ({
        id: u._id,
        ...columnasPersonales(u.datosPersonales, { nombre: u.perfil?.nombre_cliente ?? u.nombre, apellido: u.perfil?.nombre_cliente ? u.perfil?.apellido : null }),
        correo: u.correo || '—',
        rol: String(u.rol || '').toUpperCase() || '—',
        activo: Boolean(u.estado),
        sincronizacion: ETIQUETA_SINCRONIZACION[u.sincronizacion ?? 'SIN_TECHO'],
        sincronizado: u.sincronizacion === 'SINCRONIZADO',
    })), [listado.filas]);

    return {
        filas,
        busqueda,
        setBusqueda,
        cargando: listado.cargando,
        error: listado.error ? 'No se pudieron cargar los usuarios.' : null,
        paginacion: listado.controles,
    };
}

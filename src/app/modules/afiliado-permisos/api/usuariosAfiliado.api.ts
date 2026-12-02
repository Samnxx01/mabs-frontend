/**
 * Usuarios con rol CLIENTE o INVITADO (solo esos) del listado de usuarios visibles. El backend filtra por permisos y rol,
 * pagina, calcula el total y decide si entrega los datos personales.
 * EN: Client/guest users from the visible user list.
 */
import { apiFetch } from '@/app/services/api';
import type { DatosPersonalesUsuario } from '@/app/services/datosPersonalesUsuario';

export type EstadoSincronizacion = 'SINCRONIZADO' | 'PENDIENTE' | 'SIN_TECHO';

export interface UsuarioAfiliado {
    _id: string;
    correo?: string;
    nombre?: string | null;
    estado?: boolean;
    rol?: string | null;
    perfil?: { nombre_cliente?: string | null; apellido?: string | null } | null;
    datosPersonales?: DatosPersonalesUsuario;
    sincronizacion?: EstadoSincronizacion;
}

/** GET /api/registro/listarRegistro?page&limit&roles=CLIENTE,INVITADO&incluir=datosPersonales,sincronizacion[&q] */
export const listarUsuariosAfiliado = async (
    page: number,
    limit: number,
    q: string,
): Promise<{ data: UsuarioAfiliado[]; total: number }> => {
    const params = new URLSearchParams({
        page: String(page),
        limit: String(limit),
        roles: 'CLIENTE,INVITADO',
        incluir: 'datosPersonales,sincronizacion',
    });
    if (q) params.set('q', q);
    const res = await apiFetch(`/api/registro/listarRegistro?${params.toString()}`, { method: 'GET' });
    return { data: (res?.usuarios ?? []) as UsuarioAfiliado[], total: Number(res?.total ?? res?.usuarios?.length ?? 0) };
};

// Servicio HTTP: el usuario toma la herencia de su rol cuando aún no tiene herencia propia en el tenant SuperAdmin.
import { normalizePublicIdForApi } from '@/app/utils/entityPublicId';
import { apiFetch } from '@/app/services/api';

/**
 * Ejecuta `POST /api/config/permisos/creacion/admin/tenant/global/sincronizar-usuario`. Si el usuario no tiene una regla
 * parametrizada, el servidor le copia la herencia de su rol (la del principal del rol o la base del tenant); si la
 * tiene, aplica la regla. Lo que después se le parametrice se toma sobre esa herencia.
 *
 * @param usuarioId - Usuario del tenant que recibe la herencia.
 * @param tenantSuperAdminId - Tenant SA elegido en la pantalla; el servidor solo lo acepta dentro de la rama del actor.
 * @returns Mensaje del servidor.
 */
export const postTomarHerenciaDelRol = async (usuarioId: string, tenantSuperAdminId: string): Promise<string> => {
    const respuesta = await apiFetch('/api/config/permisos/creacion/admin/tenant/global/sincronizar-usuario', {
        method: 'POST',
        body: {
            usuarioId: normalizePublicIdForApi(usuarioId),
            tenantSuperAdminId: normalizePublicIdForApi(tenantSuperAdminId),
        },
    }) as { msg?: unknown } | null;
    return String(respuesta?.msg || 'El usuario tomó la herencia de su rol.');
};

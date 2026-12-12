import { apiFetch } from './api';
import type { UserId, ApiResponse } from '../../types/common';
import { encodePublicIdForPath } from '@/app/utils/entityPublicId';

/** GET /api/registro/listarRegistro?page&limit — una página de usuarios visibles con el total (calculado tras los permisos). */
export const listUsersPaginado = async (page: number, limit: number) => {
    const respuesta = await apiFetch(`/api/registro/listarRegistro?page=${page}&limit=${limit}`, { method: 'GET' });
    return { data: respuesta?.usuarios ?? [], total: Number(respuesta?.total ?? respuesta?.usuarios?.length ?? 0) };
};

export const listUsers = async () => {
    return apiFetch('/api/registro/listarRegistro', {
        method: 'GET',
    });
};

export interface AdminData {
    [key: string]: unknown;
    rol?: string;
}

export interface UpdateUserData {
    [key: string]: unknown;
}

/**
 * Alta de usuario desde la gestión de usuarios. Con rol ADMIN usa POST /api/admin/registro (requiere JWT);
 * cualquier otro rol usa el registro de cliente.
 */
export const registerAdmin = async (adminData: AdminData): Promise<ApiResponse> => {
    // Determinar el endpoint según el rol
    const endpoint = adminData.rol === 'ADMIN'
        ? '/api/admin/registro'
        : '/api/registro/client';
    
    return apiFetch(endpoint, {
        method: 'POST',
        body: adminData 
    });
};

export const updateUser = async (userId: UserId, userData: UpdateUserData): Promise<ApiResponse> => {
    const id = encodePublicIdForPath(userId);
    return apiFetch(`/api/seguridad/pruebas/actualizar/registro/${id}`, {
        method: 'PUT',
        body: userData
    });
};

export const deactivateUser = async (userId: UserId): Promise<ApiResponse> => {
    const id = encodePublicIdForPath(userId);
    return apiFetch(`/api/usuarios/inactivousuario/${id}`, {
        method: 'DELETE',
    });
};

import { useListadoPaginado } from '@/app/hooks/useListadoPaginado';
import { useUsuariosAfiliadosRealtime } from '@/app/realtime/useUsuariosAfiliadosRealtime';
import { useGobernanzaRealtime } from '@/app/realtime/useGobernanzaRealtime';
import { useState, useCallback } from 'react';
// Importamos TODOS los servicios que necesitamos
import {
    listUsersPaginado,
    registerAdmin,
    updateUser as updateUserService,  // Renombramos para evitar colisión
    deactivateUser as deactivateUserService, // Renombramos para evitar colisión
    type AdminData,
    type UpdateUserData
} from '../services/adminService';
import type { User, UserId } from '../../types/common';

/** Fila del listado paginado: el usuario más el `id` que la tabla de gestión usa como clave. */
type UsuarioListado = User & { id: string };

export const useUsers = () => {
    // --- Estados de LISTAR ---

    // --- Estados de CREAR ---
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [submitError, setSubmitError] = useState<Error | null>(null);

    // --- Estados de ACTUALIZAR ---
    const [isUpdating, setIsUpdating] = useState(false);
    const [updateError, setUpdateError] = useState<Error | null>(null);

    // --- Estados de BORRAR ---
    const [isDeleting, setIsDeleting] = useState(false);
    const [deleteError, setDeleteError] = useState<Error | null>(null);


    // --- LÓGICA DE LISTAR: paginada en el servidor; recargar conserva la página ---
    const listado = useListadoPaginado<UsuarioListado>((page, limit) => listUsersPaginado(page, limit), { tamano: 25 });
    const { recargar: recargarListado } = listado;
    const fetchUsers = useCallback(async (): Promise<void> => { recargarListado(); }, [recargarListado]);

    // Cambios de usuarios hechos en otra sesión: se refresca la página visible sin indicador de carga,
    // que en la pantalla desmontaría los diálogos abiertos.
    useUsuariosAfiliadosRealtime(() => listado.recargarSilencioso());
    useGobernanzaRealtime(({ scopes }) => {
        if (scopes.some((scope) => scope === 'usuariosTenant' || scope === 'jerarquiaUsuarios')) listado.recargarSilencioso();
    });

    // --- LÓGICA DE CREAR (createUser) ---
    const createUser = async (adminData: AdminData) => {
        try {
            setIsSubmitting(true);
            setSubmitError(null);
            const data = await registerAdmin(adminData);
            await fetchUsers(); // Refrescar la lista
            setIsSubmitting(false);
            return data;
        } catch (err) {
            setSubmitError(err as Error);
            setIsSubmitting(false);
            throw err;
        }
    };

    // --- LÓGICA DE ACTUALIZAR (updateUser) ---
    const updateUser = async (userId: UserId, userData: UpdateUserData) => {
        try {
            setIsUpdating(true);
            setUpdateError(null);
            // Llamamos al servicio de actualización
            const data = await updateUserService(userId, userData);
            await fetchUsers(); // Refrescar la lista
            setIsUpdating(false);
            return data;
        } catch (err) {
            setUpdateError(err as Error);
            setIsUpdating(false);
            throw err;
        }
    };

    // --- LÓGICA DE BORRAR (deleteUser) ---
    const deleteUser = async (userId: UserId) => {
        try {
            setIsDeleting(true);
            setDeleteError(null);
            // Llamamos al servicio de desactivación
            await deactivateUserService(userId);
            await fetchUsers(); // Refrescar la lista
            setIsDeleting(false);
        } catch (err) {
            setDeleteError(err as Error);
            setIsDeleting(false);
            throw err;
        }
    };

    // --- Exportar todo ---
    return {
        users: listado.filas,
        loadingList: listado.cargando,
        errorList: listado.error,
        paginacion: listado.controles,
        refetch: fetchUsers,

        isSubmitting,
        submitError,
        createUser,

        isUpdating,
        updateError,
        updateUser,

        isDeleting,
        deleteError,
        deleteUser
    };
};
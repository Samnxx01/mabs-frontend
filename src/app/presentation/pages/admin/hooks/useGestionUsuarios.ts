import { useState } from 'react';
import { useUsers } from '@/app/hooks/useUsers';
import type { User } from '@/types/common';

/**
 * Listado de usuarios más el estado de los modales de alta, edición y confirmación de desactivación.
 * @returns Datos de `useUsers` y las acciones de la pantalla.
 */
export function useGestionUsuarios() {
  const usuarios = useUsers();
  const { users, deleteUser } = usuarios;

  const [createModalOpen, setCreateModalOpen] = useState<boolean>(false);
  const [editModalOpen, setEditModalOpen] = useState<boolean>(false);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [openConfirmDialog, setOpenConfirmDialog] = useState<boolean>(false);
  const [userToDeleteId, setUserToDeleteId] = useState<string | null>(null);

  const handleEditClick = (id: string): void => {
    const userToEdit = users.find((user: User) => user._id === id);
    setCurrentUser(userToEdit || null);
    setEditModalOpen(true);
  };

  const confirmDelete = (id: string): void => {
    setUserToDeleteId(id);
    setOpenConfirmDialog(true);
  };

  const handlePerformDelete = async (): Promise<void> => {
    if (!userToDeleteId) return;
    setOpenConfirmDialog(false);
    try {
      await deleteUser(userToDeleteId);
    } catch (error) {
      console.error('Error al desactivar:', error);
    }
    setUserToDeleteId(null);
  };

  return {
    ...usuarios,
    createModalOpen, setCreateModalOpen, editModalOpen, setEditModalOpen, currentUser,
    openConfirmDialog, setOpenConfirmDialog, userToDeleteId, handleEditClick, confirmDelete, handlePerformDelete,
  };
}

import { useState, type FormEvent } from 'react';
import { toast } from 'react-toastify';
import {
  createAccessType,
  updateAccessType,
  deactivateAccessType,
  type AccessTypeOption,
} from '@/app/services/routesService';
import { swalFire } from '@/lib/sweetalert';
import type { AccessTypeFormState } from './gestionRutasTipos';

/**
 * Estado y acciones del modal de tipos de acceso de Gestión de Rutas: abrir, crear, editar y desactivar.
 * `loadAccessTypes` es el recargador del catálogo que mantiene el hook principal.
 */
export function useGestionRutasTiposAcceso({ loadAccessTypes }: { loadAccessTypes: () => Promise<void> }) {
  const [isAccessTypeModalOpen, setIsAccessTypeModalOpen] = useState<boolean>(false);
  const [accessTypeSubmitting, setAccessTypeSubmitting] = useState<boolean>(false);
  const [editingAccessTypeId, setEditingAccessTypeId] = useState<string>('');
  const [accessTypeForm, setAccessTypeForm] = useState<AccessTypeFormState>({
    accessType: '',
    layout: '',
  });

  /** Vacía el formulario y sale del modo edición. */
  const resetAccessTypeForm = (): void => {
    setAccessTypeForm({ accessType: '', layout: '' });
    setEditingAccessTypeId('');
  };

  /** Abre el modal con el formulario limpio. */
  const handleOpenAccessTypeModal = (): void => {
    resetAccessTypeForm();
    setIsAccessTypeModalOpen(true);
  };

  /** Crea o actualiza el tipo de acceso según haya uno en edición y recarga el catálogo. */
  const handleSubmitAccessType = async (e: FormEvent): Promise<void> => {
    e.preventDefault();
    const value = String(accessTypeForm.accessType || '').trim().toUpperCase();
    if (!value) {
      toast.error('El tipo de acceso es obligatorio');
      return;
    }

    try {
      setAccessTypeSubmitting(true);
      const payload = { accessType: value, layout: accessTypeForm.layout.trim().toUpperCase() };
      if (editingAccessTypeId) {
        await updateAccessType(editingAccessTypeId, payload);
        toast.success('Tipo de acceso actualizado');
      } else {
        await createAccessType(payload);
        toast.success('Tipo de acceso creado');
      }
      resetAccessTypeForm();
      await loadAccessTypes();
    } catch (error: unknown) {
      console.error('Error guardando tipo de acceso:', error);
      toast.error((error as Error)?.message || 'Error guardando tipo de acceso');
    } finally {
      setAccessTypeSubmitting(false);
    }
  };

  /** Carga el tipo de acceso elegido en el formulario para editarlo. */
  const handleEditAccessType = (item: AccessTypeOption): void => {
    setEditingAccessTypeId(String(item?._id || ''));
    setAccessTypeForm({
      accessType: String(item?.accessType || ''),
      layout: String(item?.layout || ''),
    });
  };

  /** Pide confirmación, desactiva el tipo de acceso y recarga el catálogo. */
  const handleDeactivateAccessType = async (id: string): Promise<void> => {
    const result = await swalFire({
      title: 'Desactivar tipo de acceso?',
      text: 'Este tipo de acceso dejara de estar disponible para nuevas parametrizaciones.',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Desactivar',
      cancelButtonText: 'Cancelar',
    });
    if (!result.isConfirmed) return;

    try {
      await deactivateAccessType(id);
      toast.success('Tipo de acceso desactivado');
      if (editingAccessTypeId === id) resetAccessTypeForm();
      await loadAccessTypes();
    } catch (error: unknown) {
      console.error('Error desactivando tipo de acceso:', error);
      toast.error((error as Error)?.message || 'Error desactivando tipo de acceso');
    }
  };

  return {
    isAccessTypeModalOpen,
    setIsAccessTypeModalOpen,
    accessTypeSubmitting,
    editingAccessTypeId,
    accessTypeForm,
    setAccessTypeForm,
    resetAccessTypeForm,
    handleOpenAccessTypeModal,
    handleSubmitAccessType,
    handleEditAccessType,
    handleDeactivateAccessType,
  };
}

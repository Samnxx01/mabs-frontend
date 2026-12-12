import { useMemo, useState } from 'react';
import { useAjustarAlCambiar } from './useAjustarAlCambiar';
import { toast } from 'sonner';
import { useAuth } from '@/app/providers/AuthProvider';
import { deleteConfigParametrizacionDesactivarRepreCoporativa } from '@/app/services/admin/desactivarRepresentanteService';
import {
  opcionesRepresentante,
  resolverAlcanceRepresentante,
  type RepresentanteListado,
} from '@/app/services/admin/representanteScopeUtil';

export type RepresentativeAction = 'DESACTIVAR' | 'ELIMINAR';

/** Valor por defecto estable: un `[]` nuevo en cada render rompería la comparación de `useAjustarAlCambiar`. */
const SIN_REPRESENTANTES: RepresentanteListado[] = [];

interface Opciones {
  idRepresentante?: string;
  representantes?: RepresentanteListado[];
  onSuccess?: () => void;
}

/**
 * Selección de representante y acción (desactivar o eliminar) con sus validaciones de alcance.
 * @returns Estado de los diálogos y la ejecución de la acción.
 */
export function useDesactivarRepresentante({ idRepresentante, representantes = SIN_REPRESENTANTES, onSuccess }: Opciones) {
  const { user } = useAuth();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [selectedRepresentativeId, setSelectedRepresentativeId] = useState('');
  const [selectedAction, setSelectedAction] = useState<RepresentativeAction>('DESACTIVAR');

  const scopeInfo = useMemo(() => resolverAlcanceRepresentante(user), [user]);
  const representativeOptions = useMemo(() => opcionesRepresentante(representantes), [representantes]);

  // Con un representante indicado se elige ese; si no, se conserva la selección mientras siga en la lista.
  useAjustarAlCambiar([idRepresentante, representativeOptions], () => {
    const fallbackId = String(idRepresentante || representativeOptions[0]?.id || '').trim();
    setSelectedRepresentativeId((current) => {
      if (idRepresentante) return fallbackId;
      const currentExists = representativeOptions.some((item) => item.id === current);
      return currentExists ? current : fallbackId;
    });
  }, { incluirMontaje: true });

  // Sin permiso de eliminar, la acción elegida vuelve a «desactivar».
  useAjustarAlCambiar([scopeInfo.canDelete, selectedAction], () => {
    if (!scopeInfo.canDelete && selectedAction === 'ELIMINAR') {
      setSelectedAction('DESACTIVAR');
    }
  });

  const executeAction = async () => {
    if (!scopeInfo.canManage) {
      toast.error('Tu scope actual no puede gestionar representantes');
      return;
    }

    if (!selectedRepresentativeId) {
      toast.error('Selecciona un representante');
      return;
    }

    if (selectedAction === 'ELIMINAR' && !scopeInfo.canDelete) {
      toast.error('Solo tenantSuperAdmin puede eliminar representantes');
      return;
    }

    setIsSubmitting(true);

    try {
      const response = await deleteConfigParametrizacionDesactivarRepreCoporativa(selectedRepresentativeId, selectedAction);

      if (response?.ok) {
        toast.success(
          selectedAction === 'ELIMINAR'
            ? 'Representante legal eliminado correctamente'
            : 'Representante legal desactivado correctamente'
        );
        setConfirmOpen(false);
        setIsDialogOpen(false);
        onSuccess?.();
        return;
      }

      toast.error(response?.msg || 'No se pudo completar la accion');
    } catch (error) {
      console.error('Error gestionando representante:', error);
      toast.error('Error de conexion con el servidor');
    } finally {
      setIsSubmitting(false);
    }
  };

  return {
    scopeInfo, representativeOptions, isDialogOpen, setIsDialogOpen, confirmOpen, setConfirmOpen, isSubmitting,
    selectedRepresentativeId, setSelectedRepresentativeId, selectedAction, setSelectedAction, executeAction,
  };
}

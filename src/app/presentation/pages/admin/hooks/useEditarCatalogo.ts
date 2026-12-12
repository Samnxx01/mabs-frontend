import { useState, type FormEvent } from 'react';
import { useAjustarAlCambiar } from './useAjustarAlCambiar';
import { toast } from 'react-toastify';
import { catalogoCorporativoService } from '@/app/services/catalogoCorporativoService';
import type { EditDialogProps } from './catalogosCorporativosTipos';

/**
 * Campos y guardado del diálogo de edición de un catálogo corporativo.
 * @returns Valores del formulario, estado de envío y manejador del submit.
 */
export function useEditarCatalogo({ item, onClose, onSaved }: EditDialogProps) {
  const [tipo_comprador, setTipoComprador] = useState(item?.tipo_comprador ?? '');
  const [sigla, setSigla] = useState(item?.sigla ?? '');
  const [submitting, setSubmitting] = useState(false);

  // Al recibir otro registro se vuelcan sus valores en el formulario.
  useAjustarAlCambiar([item], () => {
    if (item) {
      setTipoComprador(item.tipo_comprador);
      setSigla(item.sigla);
    }
  });

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!item) return;
    setSubmitting(true);
    try {
      const res = await catalogoCorporativoService.actualizar(item.iud, {
        tipo_comprador,
        sigla,
      });
      if (res?.ok) {
        toast.success('Catálogo actualizado');
        onSaved();
        onClose();
      } else {
        toast.error(res?.msg || 'No se pudo actualizar');
      }
    } catch (error) {
      toast.error((error as { message?: string } | null)?.message || 'Error al actualizar');
    } finally {
      setSubmitting(false);
    }
  };

  return { tipo_comprador, setTipoComprador, sigla, setSigla, submitting, handleSubmit };
}

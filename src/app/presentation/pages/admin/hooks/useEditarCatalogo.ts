import { useEffect, useState, type FormEvent } from 'react';
import { toast } from 'react-toastify';
import { catalogoCorporativoService } from '@/app/services/catalogoCorporativoService';
import type { EditDialogProps } from './catalogosCorporativosTipos';

/**
 * Campos y guardado del diálogo de edición de un catálogo corporativo.
 * @returns Valores del formulario, estado de envío y manejador del submit.
 */
export function useEditarCatalogo({ item, onClose, onSaved }: EditDialogProps) {
  const [tipo_comprador, setTipoComprador] = useState('');
  const [sigla, setSigla] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (item) {
      setTipoComprador(item.tipo_comprador);
      setSigla(item.sigla);
    }
  }, [item]);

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

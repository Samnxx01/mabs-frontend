/**
 * Tamaño de la imagen en la tarjeta de producto.
 * Services: productosService#actualizarImagenCard (PUT /api/productos/admin/catalogo-config/imagen-card).
 * Hooks: useImagenCardGlobal (una lectura pública compartida, hecha al montar el diálogo aunque esté cerrado).
 * Entrega borrador, alcance, errores de validación, `saving` y la confirmación pendiente de "todos".
 */
import { refreshImagenCardGlobal, useImagenCardGlobal } from '@/app/hooks/useImagenCardGlobal';
import productosService from '@/app/services/productosService';
import type { ProductoImagenCardTarget } from '@/app/types/inventarioProductosPresentacion';
import { normalizeImagenCard, resolveImagenCard, validateImagenCard, type ImagenCardCampo, type ImagenCardConfig } from '@/app/utils/imagenCard';
import { useEffect, useMemo, useState } from 'react';
import { toast } from 'react-toastify';

type ImagenCardScope = 'producto' | 'todos';

export function useProductoImagenCardModal({ target, onClose, onSaved }: {
  target: ProductoImagenCardTarget | null;
  onClose: () => void;
  onSaved: (scope: ImagenCardScope, relacionId: string, config: ImagenCardConfig | null) => void;
}) {
  const global = useImagenCardGlobal();
  const [draft, setDraft] = useState<ImagenCardConfig>(global);
  const [scope, setScope] = useState<ImagenCardScope>('producto');
  const [saving, setSaving] = useState(false);
  const [confirmando, setConfirmando] = useState(false);

  // Se ajusta durante el render al abrir/cambiar/cerrar el producto (comparando con el valor previo); `global` puede llegar
  // después sin pisar lo que se esté editando, porque solo se lee cuando cambia `target`.
  const [targetPrevio, setTargetPrevio] = useState<typeof target | undefined>(undefined);
  if (targetPrevio !== target) {
    setTargetPrevio(target);
    // El alcance SIEMPRE vuelve a "Solo este producto" al abrir o al cerrar, para que una
    // selección previa de "Todos" nunca quede pegada en la siguiente edición.
    setScope('producto');
    setConfirmando(false);
    if (target) setDraft(resolveImagenCard(target.imagenCard, global));
  }

  const errors = useMemo(() => validateImagenCard(draft), [draft]);
  const valid = Object.keys(errors).length === 0;
  const tieneOverride = Boolean(target?.imagenCard);

  const handleNumber = (campo: ImagenCardCampo, value: string): void => {
    setDraft((prev) => ({ ...prev, [campo]: value === '' ? NaN : Number(value) }));
  };

  const save = async (
    payloadScope: ImagenCardScope,
    config: ImagenCardConfig | null,
    confirmado = false,
  ): Promise<void> => {
    if (!target) return;

    // "Todos" reemplaza el tamaño global y borra los tamaños personalizados de cada producto:
    // se pide confirmación explícita, EN el propio diálogo. Una alerta externa (SweetAlert) queda
    // inerte porque el diálogo modal de Radix bloquea los clics fuera de su contenido.
    if (payloadScope === 'todos' && !confirmado) {
      setConfirmando(true);
      return;
    }

    setSaving(true);
    try {
      await productosService.actualizarImagenCard({
        scope: payloadScope,
        relacionId: payloadScope === 'producto' ? target.relacionId : undefined,
        imagenCard: config,
      });
      if (payloadScope === 'todos') await refreshImagenCardGlobal();
      toast.success(
        payloadScope === 'todos'
          ? 'Tamaño aplicado a todos los productos.'
          : config
            ? 'Tamaño guardado para este producto.'
            : 'El producto vuelve a usar el tamaño global.'
      );
      onSaved(payloadScope, target.relacionId, config ? normalizeImagenCard(config) : null);
      onClose();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'No se pudo guardar el tamaño de la imagen.');
    } finally {
      setSaving(false);
    }
  };

  return { draft, setDraft, scope, setScope, saving, confirmando, setConfirmando, errors, valid, tieneOverride, handleNumber, save };
}

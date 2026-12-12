/**
 * Tamaño de imagen de categorías y subcategorías.
 * Services: productosService#actualizarImagenCategoria (PUT /api/productos/admin/catalogo-config/imagen-categorias).
 * Hooks: useImagenCategoriasGlobal (una lectura pública compartida, hecha al montar el diálogo aunque esté cerrado).
 * "completo" guarda categoría y subcategoría en cascada (la segunda espera a la primera). Entrega borrador, alcance,
 * errores de validación, `saving` y la confirmación pendiente. No abre suscripciones propias.
 */
import { refreshImagenCategoriasGlobal, useImagenCategoriasGlobal } from '@/app/hooks/useImagenCategoriasGlobal';
import productosService from '@/app/services/productosService';
import type { CategoriaImagenTarget } from '@/app/types/inventarioProductosPresentacion';
import { normalizeImagen, resolveImagen, validateImagen, type ImagenCircularConfig, type ImagenConfig, type ImagenEntidad } from '@/app/utils/imagenCategoria';
import { useEffect, useMemo, useState } from 'react';
import { toast } from 'react-toastify';

/** 'completo' = todas las categorías padre Y todas las subcategorías (solo en el modal). */
type ModalScope = 'item' | 'todos' | 'completo';

export function useCategoriaImagenModal({ target, onClose, onSaved, textosPorEntidad }: {
  target: CategoriaImagenTarget | null;
  onClose: () => void;
  onSaved: (entidad: ImagenEntidad, scope: 'item' | 'todos', itemId: string, config: ImagenConfig | null) => void;
  textosPorEntidad: Record<ImagenEntidad, { titulo: string; item: string; itemHint: string; todos: string; todosHint: string; plural: string }>;
}) {
  const global = useImagenCategoriasGlobal();
  const entidad: ImagenEntidad = target?.entidad ?? 'categoria';
  const textos = textosPorEntidad[entidad];

  const [draft, setDraft] = useState<ImagenCircularConfig>(global.categoria);
  const [scope, setScope] = useState<ModalScope>('item');
  const [saving, setSaving] = useState(false);
  const [confirmando, setConfirmando] = useState(false);

  // Se ajusta durante el render al abrir/cambiar/cerrar el ítem (comparando con el valor previo); `global` puede llegar
  // después sin pisar lo que se esté editando, porque solo se lee cuando cambia `target`.
  const [targetPrevio, setTargetPrevio] = useState<typeof target | undefined>(undefined);
  if (targetPrevio !== target) {
    setTargetPrevio(target);
    // El alcance SIEMPRE vuelve a "Solo este ítem" al abrir o al cerrar, para que una
    // selección previa de "Todas" nunca quede pegada en la siguiente edición.
    setScope('item');
    setConfirmando(false);
    if (target) setDraft(resolveImagen(target.entidad, target.imagenCard, global[target.entidad]));
  }

  const errors = useMemo(() => validateImagen(entidad, draft), [entidad, draft]);
  const valid = Object.keys(errors).length === 0;
  const tieneOverride = Boolean(target?.imagenCard);

  const handleNumber = (campo: keyof ImagenCircularConfig, value: string): void => {
    setDraft((prev) => ({ ...prev, [campo]: value === '' ? NaN : Number(value) }));
  };

  const save = async (
    payloadScope: ModalScope,
    imagen: ImagenConfig | null,
    confirmado = false,
  ): Promise<void> => {
    if (!target) return;

    // "Todas" y "Completo" reemplazan el tamaño global y borran los tamaños personalizados de cada ítem:
    // se pide confirmación explícita, EN el propio diálogo. Una alerta externa (SweetAlert) queda
    // inerte porque el diálogo modal de Radix bloquea los clics fuera de su contenido.
    if (payloadScope !== 'item' && !confirmado) {
      setConfirmando(true);
      return;
    }

    setSaving(true);
    // "Completo": el mismo diámetro a categorías y subcategorías, ajustado a los límites de cada una.
    const entidades: ImagenEntidad[] = payloadScope === 'completo' ? ['categoria', 'subcategoria'] : [target.entidad];
    const aplicadas: ImagenEntidad[] = [];
    try {
      for (const ent of entidades) {
        const imagenEnt = imagen && ent !== target.entidad ? normalizeImagen(ent, imagen) : imagen;
        await productosService.actualizarImagenCategoria({
          entidad: ent,
          scope: payloadScope === 'item' ? 'item' : 'todos',
          itemId: payloadScope === 'item' ? target.itemId : undefined,
          imagen: imagenEnt,
        });
        aplicadas.push(ent);
      }
      if (payloadScope !== 'item') await refreshImagenCategoriasGlobal();
      toast.success(
        payloadScope === 'completo'
          ? 'Tamaño aplicado a todas las categorías y subcategorías.'
          : payloadScope === 'todos'
            ? `Tamaño aplicado a todas las ${textos.plural}.`
            : imagen
              ? 'Tamaño guardado.'
              : 'Vuelve a usar el tamaño global.'
      );
      onClose();
    } catch (error) {
      if (aplicadas.length) await refreshImagenCategoriasGlobal();
      toast.error(error instanceof Error ? error.message : 'No se pudo guardar el tamaño de la imagen.');
    } finally {
      // Se notifica lo aplicado aunque la segunda entidad falle, para que la lista local no quede desfasada.
      aplicadas.forEach((ent) => {
        onSaved(ent, payloadScope === 'item' ? 'item' : 'todos', target.itemId, imagen ? normalizeImagen(ent, imagen) : null);
      });
      setSaving(false);
    }
  };

  return { entidad, textos, draft, scope, setScope, saving, confirmando, setConfirmando, errors, valid, tieneOverride, handleNumber, save };
}

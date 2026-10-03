import React, { useEffect, useMemo, useState } from 'react';
import { toast } from 'react-toastify';
import { Loader2, Ruler } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import productosService from '@/app/services/productosService';
import { refreshImagenCategoriasGlobal, useImagenCategoriasGlobal } from '@/app/hooks/useImagenCategoriasGlobal';
import {
  LIMITES,
  normalizeImagen,
  resolveImagen,
  validateImagen,
  type ImagenCircularConfig,
  type ImagenConfig,
  type ImagenEntidad,
} from '@/app/utils/imagenCategoria';

export type ImagenCategoriaScope = 'item' | 'todos';

export interface CategoriaImagenTarget {
  entidad: ImagenEntidad;
  itemId: string;
  nombre: string;
  imagenCard?: Partial<ImagenCircularConfig> | null;
}

interface Props {
  target: CategoriaImagenTarget | null;
  onClose: () => void;
  /** `config` null = el ítem volvió a heredar el tamaño global. */
  onSaved: (entidad: ImagenEntidad, scope: ImagenCategoriaScope, itemId: string, config: ImagenConfig | null) => void;
  /** Para el aviso de "Todas": cuántas hay de esa entidad y cuántas tienen tamaño propio. */
  totalItems?: number;
  itemsPersonalizados?: number;
}

const TEXTOS = {
  categoria: {
    titulo: 'Tamaño de la categoría (círculo)',
    item: 'Solo esta categoría',
    itemHint: 'Guarda un diámetro personalizado para esta categoría',
    todos: 'Todas las categorías',
    todosHint: 'Cambia el diámetro global de las categorías y reemplaza los personalizados. No afecta a las subcategorías',
    plural: 'categorías',
  },
  subcategoria: {
    titulo: 'Tamaño de la subcategoría (círculo)',
    item: 'Solo esta subcategoría',
    itemHint: 'Guarda un diámetro personalizado para esta subcategoría',
    todos: 'Todas las subcategorías',
    todosHint: 'Cambia el diámetro global de las subcategorías y reemplaza los personalizados. No afecta a las categorías',
    plural: 'subcategorías',
  },
} as const;

const GRUPOS = [
  { titulo: 'Móvil (< 768px)', campo: 'diametroMovil', anchoCard: 170 },
  { titulo: 'Escritorio (≥ 768px)', campo: 'diametroEscritorio', anchoCard: 280 },
] as const;

const ESCALA = 0.4;

/** Miniatura del círculo con el diámetro actual (escala fija) para ver el resultado antes de guardar. */
function Preview({ diametro, anchoCard }: { diametro: number; anchoCard: number }) {
  const d = (Number.isFinite(diametro) ? Math.max(diametro, 0) : 0) * ESCALA;
  return (
    <div className="flex justify-center rounded-sm border bg-muted/30 p-2" style={{ width: anchoCard * ESCALA }}>
      <div className="rounded-full bg-primary/30" style={{ height: d, width: d }} />
    </div>
  );
}

export default function CategoriaImagenModal({
  target,
  onClose,
  onSaved,
  totalItems,
  itemsPersonalizados,
}: Props): React.ReactElement {
  const global = useImagenCategoriasGlobal();
  const entidad: ImagenEntidad = target?.entidad ?? 'categoria';
  const textos = TEXTOS[entidad];

  const [draft, setDraft] = useState<ImagenCircularConfig>(global.categoria);
  const [scope, setScope] = useState<ImagenCategoriaScope>('item');
  const [saving, setSaving] = useState(false);
  const [confirmando, setConfirmando] = useState(false);

  useEffect(() => {
    // El alcance SIEMPRE vuelve a "Solo este ítem" al abrir o al cerrar, para que una
    // selección previa de "Todas" nunca quede pegada en la siguiente edición.
    setScope('item');
    setConfirmando(false);
    if (!target) return;
    setDraft(resolveImagen(target.entidad, target.imagenCard, global[target.entidad]));
    // Solo al abrir/cambiar de ítem; `global` puede llegar después sin pisar lo que se esté editando.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [target]);

  const errors = useMemo(() => validateImagen(entidad, draft), [entidad, draft]);
  const valid = Object.keys(errors).length === 0;
  const tieneOverride = Boolean(target?.imagenCard);

  const handleNumber = (campo: keyof ImagenCircularConfig, value: string): void => {
    setDraft((prev) => ({ ...prev, [campo]: value === '' ? NaN : Number(value) }));
  };

  const save = async (
    payloadScope: ImagenCategoriaScope,
    imagen: ImagenConfig | null,
    confirmado = false,
  ): Promise<void> => {
    if (!target) return;

    // "Todas" reemplaza el tamaño global y borra los tamaños personalizados de cada ítem:
    // se pide confirmación explícita, EN el propio diálogo. Una alerta externa (SweetAlert) queda
    // inerte porque el diálogo modal de Radix bloquea los clics fuera de su contenido.
    if (payloadScope === 'todos' && !confirmado) {
      setConfirmando(true);
      return;
    }

    setSaving(true);
    try {
      await productosService.actualizarImagenCategoria({
        entidad: target.entidad,
        scope: payloadScope,
        itemId: payloadScope === 'item' ? target.itemId : undefined,
        imagen,
      });
      if (payloadScope === 'todos') await refreshImagenCategoriasGlobal();
      toast.success(
        payloadScope === 'todos'
          ? `Tamaño aplicado a todas las ${textos.plural}.`
          : imagen
            ? 'Tamaño guardado.'
            : 'Vuelve a usar el tamaño global.'
      );
      onSaved(target.entidad, payloadScope, target.itemId, imagen ? normalizeImagen(target.entidad, imagen) : null);
      onClose();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'No se pudo guardar el tamaño de la imagen.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={!!target} onOpenChange={(open) => { if (!open && !saving) onClose(); }}>
      <DialogContent className="max-w-xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Ruler className="h-4 w-4 text-primary" /> {textos.titulo}
          </DialogTitle>
          <DialogDescription className="truncate" title={target?.nombre}>
            {target?.nombre} · siempre se muestra redonda
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            {GRUPOS.map(({ titulo, campo, anchoCard }) => {
              const lim = LIMITES[entidad][campo];
              const error = errors[campo];
              return (
                <div key={campo} className="space-y-2 rounded-md border p-3">
                  <p className="text-xs font-semibold">{titulo}</p>
                  <label className="flex items-center justify-between gap-2 text-xs">
                    {lim.label}
                    <span className="flex items-center gap-1">
                      <input
                        type="number"
                        min={lim.min}
                        max={lim.max}
                        value={Number.isFinite(draft[campo]) ? draft[campo] : ''}
                        onChange={(e) => handleNumber(campo, e.target.value)}
                        aria-invalid={!!error}
                        className={`h-8 w-20 rounded-md border bg-background px-2 text-sm ${error ? 'border-destructive' : 'border-input'}`}
                      />
                      <span className="w-4 text-muted-foreground">{lim.unidad}</span>
                    </span>
                  </label>
                  <p className={`text-[11px] ${error ? 'text-destructive' : 'text-muted-foreground'}`}>
                    {error ?? `${lim.min}–${lim.max} ${lim.unidad}`}
                  </p>
                  <Preview diametro={draft[campo]} anchoCard={anchoCard} />
                </div>
              );
            })}
          </div>
          <p className="text-[11px] text-muted-foreground">
            Se dibuja un círculo con el nombre debajo; el diámetro cambia entre móvil y escritorio.
            Los límites evitan tamaños que rompan el diseño. Categorías y subcategorías se configuran por separado.
          </p>

          <fieldset className="space-y-2">
            <legend className="text-xs font-medium">¿A qué aplica?</legend>
            {([
              { value: 'item', label: textos.item, hint: textos.itemHint },
              { value: 'todos', label: textos.todos, hint: textos.todosHint },
            ] as const).map((opt) => (
              <label key={opt.value} className="flex cursor-pointer items-start gap-2 rounded-md border p-2 text-sm">
                <input
                  type="radio"
                  name="imagen-categoria-scope"
                  className="mt-1"
                  checked={scope === opt.value}
                  onChange={() => { setScope(opt.value); setConfirmando(false); }}
                />
                <span>
                  {opt.label}
                  <span className="block text-[11px] text-muted-foreground">{opt.hint}</span>
                </span>
              </label>
            ))}
          </fieldset>
        </div>

        {confirmando ? (
          <div role="alertdialog" aria-live="polite" className="space-y-3 rounded-md border border-warning bg-warning/20 p-3">
            <p className="text-sm font-semibold">Aplicar a todas las {textos.plural}</p>
            <p className="text-sm">
              Se usará este tamaño en {totalItems ?? 'todas las'} {textos.plural} y se reemplazarán los tamaños personalizados
              {itemsPersonalizados ? ` (${itemsPersonalizados} con tamaño propio)` : ''}. ¿Continuar?
            </p>
            <div className="flex justify-end gap-2">
              <Button variant="outline" size="sm" onClick={() => setConfirmando(false)} disabled={saving}>Cancelar</Button>
              <Button size="sm" disabled={saving} onClick={() => { void save('todos', draft, true); }}>
                {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Sí, aplicar a todas
              </Button>
            </div>
          </div>
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
            {tieneOverride ? (
              <Button variant="ghost" size="sm" disabled={saving} onClick={() => { void save('item', null); }}>
                Usar tamaño global
              </Button>
            ) : <span />}
            <div className="flex gap-2">
              <Button variant="outline" size="sm" onClick={onClose} disabled={saving}>Cancelar</Button>
              <Button size="sm" disabled={saving || !valid} onClick={() => { void save(scope, draft); }}>
                {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Guardar
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

import React, { useEffect, useMemo, useState } from 'react';
import { toast } from 'react-toastify';
import { Loader2, Ruler } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import productosService from '@/app/services/productosService';
import { refreshImagenCategoriasGlobal, useImagenCategoriasGlobal } from '@/app/hooks/useImagenCategoriasGlobal';
import {
  LIMITES_CATEGORIA,
  LIMITES_SUBCATEGORIA,
  normalizeCategoria,
  normalizeSubcategoria,
  resolveCategoria,
  resolveSubcategoria,
  validateImagen,
  type CampoLimite,
  type ImagenCategoriaAjuste,
  type ImagenCategoriaConfig,
  type ImagenConfig,
  type ImagenEntidad,
  type ImagenSubcategoriaConfig,
} from '@/app/utils/imagenCategoria';

export type ImagenCategoriaScope = 'item' | 'todos';

export interface CategoriaImagenTarget {
  entidad: ImagenEntidad;
  itemId: string;
  nombre: string;
  imagenCard?: Partial<ImagenCategoriaConfig> & Partial<ImagenSubcategoriaConfig> | null;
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

const AJUSTES: { value: ImagenCategoriaAjuste; label: string; hint: string }[] = [
  { value: 'contain', label: 'Ajustar (aspecto actual)', hint: 'La imagen se ve completa dentro de la tarjeta, con margen' },
  { value: 'cover', label: 'Llenar (recorta bordes)', hint: 'La imagen ocupa toda la tarjeta' },
  { value: 'completa', label: 'Completa', hint: 'Se adapta a la proporción de la foto, sin recortes ni bandas. El alto es el máximo' },
];

const TEXTOS = {
  categoria: {
    titulo: 'Tamaño de la imagen de la categoría',
    item: 'Solo esta categoría',
    itemHint: 'Guarda un tamaño personalizado para esta categoría',
    todos: 'Todas las categorías',
    todosHint: 'Cambia el tamaño global y reemplaza los tamaños personalizados de las categorías',
    plural: 'categorías',
  },
  subcategoria: {
    titulo: 'Tamaño de la imagen de la subcategoría',
    item: 'Solo esta subcategoría',
    itemHint: 'Guarda un diámetro personalizado para esta subcategoría',
    todos: 'Todas las subcategorías',
    todosHint: 'Cambia el diámetro global y reemplaza los diámetros personalizados de las subcategorías',
    plural: 'subcategorías',
  },
} as const;

const GRUPOS_CATEGORIA = [
  { titulo: 'Móvil (< 768px)', campos: ['altoMovil', 'anchoMovil'], anchoCard: 170 },
  { titulo: 'Escritorio (≥ 768px)', campos: ['altoEscritorio', 'anchoEscritorio'], anchoCard: 280 },
] as const;

const GRUPOS_SUBCATEGORIA = [
  { titulo: 'Móvil (< 768px)', campos: ['diametroMovil'], anchoCard: 170 },
  { titulo: 'Escritorio (≥ 768px)', campos: ['diametroEscritorio'], anchoCard: 280 },
] as const;

const ESCALA = 0.4;

/** Miniatura con las medidas actuales (escala fija) para ver el resultado antes de guardar. */
function Preview({ entidad, valores, anchoCard }: { entidad: ImagenEntidad; valores: Record<string, number | string>; anchoCard: number }) {
  if (entidad === 'subcategoria') {
    const d = Math.max(Number(valores.diametroMovil ?? valores.diametroEscritorio) || 0, 0) * ESCALA;
    return (
      <div className="flex justify-center rounded-sm border bg-muted/30 p-2" style={{ width: anchoCard * ESCALA }}>
        <div className="rounded-full bg-primary/30" style={{ height: d, width: d }} />
      </div>
    );
  }
  const ajuste = valores.ajuste as ImagenCategoriaAjuste;
  const alto = Math.max(Number(valores.altoMovil ?? valores.altoEscritorio) || 0, 0);
  const ancho = ajuste === 'completa' ? 100 : Math.min(Math.max(Number(valores.anchoMovil ?? valores.anchoEscritorio) || 0, 0), 100);
  const anchoCajaPx = anchoCard * ESCALA * (ancho / 100);
  const altoPx = ajuste === 'completa' ? Math.min(alto * ESCALA, anchoCajaPx * (9 / 16)) : alto * ESCALA;
  return (
    <div className="rounded-sm border bg-muted/30" style={{ width: anchoCard * ESCALA }}>
      <div className="flex justify-center overflow-hidden" style={{ height: altoPx }}>
        <div className={`h-full border-x ${ajuste === 'contain' ? 'bg-primary/20 m-1' : 'bg-primary/30'}`} style={{ width: `${ancho}%` }} />
      </div>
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
  const limites: Record<string, CampoLimite> = entidad === 'categoria' ? LIMITES_CATEGORIA : LIMITES_SUBCATEGORIA;
  const grupos = entidad === 'categoria' ? GRUPOS_CATEGORIA : GRUPOS_SUBCATEGORIA;

  const [draft, setDraft] = useState<ImagenConfig>(global.categoria);
  const [scope, setScope] = useState<ImagenCategoriaScope>('item');
  const [saving, setSaving] = useState(false);
  const [confirmando, setConfirmando] = useState(false);

  useEffect(() => {
    // El alcance SIEMPRE vuelve a "Solo este ítem" al abrir o al cerrar, para que una
    // selección previa de "Todas" nunca quede pegada en la siguiente edición.
    setScope('item');
    setConfirmando(false);
    if (!target) return;
    setDraft(
      target.entidad === 'categoria'
        ? resolveCategoria(target.imagenCard, global.categoria)
        : resolveSubcategoria(target.imagenCard, global.subcategoria),
    );
    // Solo al abrir/cambiar de ítem; `global` puede llegar después sin pisar lo que se esté editando.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [target]);

  const values = draft as unknown as Record<string, number | string>;
  const errors = useMemo(() => validateImagen(entidad, draft), [entidad, draft]);
  const valid = Object.keys(errors).length === 0;
  const tieneOverride = Boolean(target?.imagenCard);
  const esCompleta = entidad === 'categoria' && (draft as ImagenCategoriaConfig).ajuste === 'completa';

  const handleNumber = (campo: string, value: string): void => {
    setDraft((prev) => ({ ...prev, [campo]: value === '' ? NaN : Number(value) }) as ImagenConfig);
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
      onSaved(
        target.entidad,
        payloadScope,
        target.itemId,
        imagen ? (target.entidad === 'categoria' ? normalizeCategoria(imagen as ImagenCategoriaConfig) : normalizeSubcategoria(imagen as ImagenSubcategoriaConfig)) : null,
      );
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
            {target?.nombre}
            {entidad === 'subcategoria' ? ' · siempre se muestra redonda' : ''}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            {grupos.map(({ titulo, campos, anchoCard }) => (
              <div key={titulo} className="space-y-2 rounded-md border p-3">
                <p className="text-xs font-semibold">{titulo}</p>
                {campos.map((campo) => {
                  const lim = limites[campo];
                  const error = errors[campo];
                  // En "Completa" la foto usa todo el ancho de la tarjeta: el ancho no se edita.
                  const bloqueado = esCompleta && campo.startsWith('ancho');
                  return (
                    <div key={campo} className="space-y-1">
                      <label className="flex items-center justify-between gap-2 text-xs">
                        {lim.label}
                        <span className="flex items-center gap-1">
                          <input
                            type="number"
                            min={lim.min}
                            max={lim.max}
                            value={Number.isFinite(values[campo]) ? values[campo] : ''}
                            onChange={(e) => handleNumber(campo, e.target.value)}
                            aria-invalid={!!error}
                            disabled={bloqueado}
                            className={`h-8 w-20 rounded-md border bg-background px-2 text-sm disabled:cursor-not-allowed disabled:opacity-50 ${error ? 'border-destructive' : 'border-input'}`}
                          />
                          <span className="w-4 text-muted-foreground">{lim.unidad}</span>
                        </span>
                      </label>
                      <p className={`text-[11px] ${error ? 'text-destructive' : 'text-muted-foreground'}`}>
                        {bloqueado
                          ? 'No aplica en "Completa": usa todo el ancho'
                          : error ?? `${lim.min}–${lim.max} ${lim.unidad}${esCompleta && campo.startsWith('alto') ? ' (máximo)' : ''}`}
                      </p>
                    </div>
                  );
                })}
                <Preview entidad={entidad} valores={values} anchoCard={anchoCard} />
              </div>
            ))}
          </div>
          <p className="text-[11px] text-muted-foreground">
            {entidad === 'categoria'
              ? 'El ancho es un porcentaje del ancho de la tarjeta (no píxeles), así la imagen se adapta a cualquier pantalla. '
              : 'La subcategoría se dibuja como un círculo con el nombre debajo; el diámetro cambia entre móvil y escritorio. '}
            Los límites evitan tamaños que rompan el diseño.
          </p>

          {entidad === 'categoria' && (
            <fieldset className="space-y-2">
              <legend className="text-xs font-medium">Ajuste de la imagen</legend>
              {AJUSTES.map((opt) => (
                <label key={opt.value} className="flex cursor-pointer items-start gap-2 rounded-md border p-2 text-sm">
                  <input
                    type="radio"
                    name="imagen-categoria-ajuste"
                    className="mt-1"
                    checked={(draft as ImagenCategoriaConfig).ajuste === opt.value}
                    onChange={() => setDraft((prev) => (
                      opt.value === 'completa'
                        ? { ...prev, ajuste: opt.value, anchoMovil: 100, anchoEscritorio: 100 }
                        : { ...prev, ajuste: opt.value }
                    ) as ImagenConfig)}
                  />
                  <span>
                    {opt.label}
                    <span className="block text-[11px] text-muted-foreground">{opt.hint}</span>
                  </span>
                </label>
              ))}
            </fieldset>
          )}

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

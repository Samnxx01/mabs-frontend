import { refreshImagenCardGlobal,useImagenCardGlobal } from '@/app/hooks/useImagenCardGlobal';
import productosService from '@/app/services/productosService';
import type { ProductoImagenCardTarget } from '@/app/types/inventarioProductosPresentacion';
import {
IMAGEN_CARD_LIMITES,
normalizeImagenCard,
resolveImagenCard,
validateImagenCard,
type ImagenCardAjuste,
type ImagenCardCampo,
type ImagenCardConfig,
} from '@/app/utils/imagenCard';
import { Button } from '@/components/ui/button';
import { Dialog,DialogContent,DialogDescription,DialogHeader,DialogTitle } from '@/components/ui/dialog';
import { Loader2,Ruler } from 'lucide-react';
import React,{ useEffect,useMemo,useState } from 'react';
import { toast } from 'react-toastify';
export type { ProductoImagenCardTarget } from '@/app/types/inventarioProductosPresentacion';

export type ImagenCardScope = 'producto' | 'todos';



interface Props {
  target: ProductoImagenCardTarget | null;
  onClose: () => void;
  /** `config` null = el producto volvió a heredar el tamaño global. */
  onSaved: (scope: ImagenCardScope, relacionId: string, config: ImagenCardConfig | null) => void;
  /** Para el aviso de "Todos": cuántos productos hay y cuántos tienen tamaño propio. */
  totalProductos?: number;
  productosPersonalizados?: number;
}

const AJUSTES: { value: ImagenCardAjuste; label: string; hint: string }[] = [
  { value: 'completa', label: 'Completa', hint: 'Se adapta a la proporción de la foto: sin recortes ni bandas. El alto es el máximo' },
  { value: 'cover', label: 'Llenar (recorta bordes)', hint: 'La imagen ocupa toda su caja de tamaño fijo' },
  { value: 'contain', label: 'Ajustar (caja fija)', hint: 'Se ve completa dentro de una caja fija; puede dejar bandas' },
];

const SCOPES: { value: ImagenCardScope; label: string; hint: string }[] = [
  { value: 'producto', label: 'Solo este producto', hint: 'Guarda un tamaño personalizado para este producto' },
  { value: 'todos', label: 'Todos los productos', hint: 'Cambia el tamaño global y reemplaza los tamaños personalizados' },
];

const GRUPOS: { titulo: string; alto: ImagenCardCampo; ancho: ImagenCardCampo }[] = [
  { titulo: 'Móvil (< 768px)', alto: 'altoMovil', ancho: 'anchoMovil' },
  { titulo: 'Escritorio (≥ 768px)', alto: 'altoEscritorio', ancho: 'anchoEscritorio' },
];

/** Miniatura de la tarjeta con las medidas actuales (escala fija) para ver el resultado antes de guardar. */
function Preview({ alto, ancho, ajuste, anchoCard }: { alto: number; ancho: number; ajuste: ImagenCardAjuste; anchoCard: number }) {
  const escala = 0.4;
  // "Completa" toma la proporción de la foto (se simula 16:9) hasta el alto máximo; las demás usan caja fija.
  const anchoCajaPx = anchoCard * escala * (Math.min(Math.max(ancho, 0), 100) / 100);
  const altoPx = ajuste === 'completa'
    ? Math.min(Math.max(alto, 0) * escala, anchoCajaPx * (9 / 16))
    : Math.max(alto, 0) * escala;
  return (
    <div className="rounded-sm border bg-muted/30" style={{ width: anchoCard * escala }}>
      <div className="flex justify-center overflow-hidden" style={{ height: altoPx }}>
        <div
          className={`h-full border-x ${ajuste === 'contain' ? 'bg-primary/20 p-1' : 'bg-primary/30'}`}
          style={{ width: `${Math.min(Math.max(ancho, 0), 100)}%` }}
        />
      </div>
      <div className="h-4 bg-card" />
    </div>
  );
}

export default function ProductoImagenCardModal({
  target,
  onClose,
  onSaved,
  totalProductos,
  productosPersonalizados,
}: Props): React.ReactElement {
  const global = useImagenCardGlobal();
  const [draft, setDraft] = useState<ImagenCardConfig>(global);
  const [scope, setScope] = useState<ImagenCardScope>('producto');
  const [saving, setSaving] = useState(false);
  const [confirmando, setConfirmando] = useState(false);

  useEffect(() => {
    // El alcance SIEMPRE vuelve a "Solo este producto" al abrir o al cerrar, para que una
    // selección previa de "Todos" nunca quede pegada en la siguiente edición.
    setScope('producto');
    setConfirmando(false);
    if (!target) return;
    setDraft(resolveImagenCard(target.imagenCard, global));
    // Solo al abrir/cambiar de producto; `global` puede llegar después sin pisar lo que se esté editando.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [target]);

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

  return (
    <Dialog open={!!target} onOpenChange={(open) => { if (!open && !saving) onClose(); }}>
      <DialogContent className="max-w-xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Ruler className="h-4 w-4 text-primary" /> Tamaño de la imagen en la tarjeta
          </DialogTitle>
          <DialogDescription className="truncate" title={target?.nombre}>
            {target?.nombre}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            {GRUPOS.map(({ titulo, alto, ancho }, idx) => (
              <div key={alto} className="space-y-2 rounded-md border p-3">
                <p className="text-xs font-semibold">{titulo}</p>
                {[alto, ancho].map((campo) => {
                  const lim = IMAGEN_CARD_LIMITES[campo];
                  const error = errors[campo];
                  // En "Completa" la foto usa todo el ancho de la tarjeta: el ancho no se edita.
                  const anchoBloqueado = campo === ancho && draft.ajuste === 'completa';
                  return (
                    <div key={campo} className="space-y-1">
                      <label className="flex items-center justify-between gap-2 text-xs">
                        {campo === alto ? 'Alto' : 'Ancho'}
                        <span className="flex items-center gap-1">
                          <input
                            type="number"
                            min={lim.min}
                            max={lim.max}
                            value={Number.isFinite(draft[campo]) ? draft[campo] : ''}
                            onChange={(e) => handleNumber(campo, e.target.value)}
                            aria-invalid={!!error}
                            disabled={anchoBloqueado}
                            className={`h-8 w-20 rounded-md border bg-background px-2 text-sm disabled:cursor-not-allowed disabled:opacity-50 ${error ? 'border-destructive' : 'border-input'}`}
                          />
                          <span className="w-4 text-muted-foreground">{lim.unidad}</span>
                        </span>
                      </label>
                      <p className={`text-[11px] ${error ? 'text-destructive' : 'text-muted-foreground'}`}>
                        {anchoBloqueado
                          ? 'No aplica en "Completa": usa todo el ancho'
                          : error ?? `${lim.min}–${lim.max} ${lim.unidad}${campo === alto && draft.ajuste === 'completa' ? ' (máximo)' : ''}`}
                      </p>
                    </div>
                  );
                })}
                <Preview
                  alto={draft[alto]}
                  ancho={draft.ajuste === 'completa' ? 100 : draft[ancho]}
                  ajuste={draft.ajuste}
                  anchoCard={idx === 0 ? 170 : 280}
                />
              </div>
            ))}
          </div>
          <p className="text-[11px] text-muted-foreground">
            El ancho es un porcentaje del ancho de la tarjeta (no píxeles), así la imagen se adapta a cualquier pantalla.
            Los límites evitan tamaños que rompan el diseño en móvil o escritorio.
          </p>

          <fieldset className="space-y-2">
            <legend className="text-xs font-medium">Ajuste de la imagen</legend>
            {AJUSTES.map((opt) => (
              <label key={opt.value} className="flex cursor-pointer items-start gap-2 rounded-md border p-2 text-sm">
                <input
                  type="radio"
                  name="imagen-card-ajuste"
                  className="mt-1"
                  checked={draft.ajuste === opt.value}
                  onChange={() => setDraft((prev) => (
                    opt.value === 'completa'
                      ? { ...prev, ajuste: opt.value, anchoMovil: 100, anchoEscritorio: 100 }
                      : { ...prev, ajuste: opt.value }
                  ))}
                />
                <span>
                  {opt.label}
                  <span className="block text-[11px] text-muted-foreground">{opt.hint}</span>
                </span>
              </label>
            ))}
          </fieldset>

          <fieldset className="space-y-2">
            <legend className="text-xs font-medium">¿A qué productos aplica?</legend>
            {SCOPES.map((opt) => (
              <label key={opt.value} className="flex cursor-pointer items-start gap-2 rounded-md border p-2 text-sm">
                <input
                  type="radio"
                  name="imagen-card-scope"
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
            <p className="text-sm font-semibold">Aplicar a todos los productos</p>
            <p className="text-sm">
              Se usará este tamaño en {totalProductos ?? 'todos los'} productos y se reemplazarán los tamaños personalizados
              {productosPersonalizados ? ` (${productosPersonalizados} con tamaño propio)` : ''}. ¿Continuar?
            </p>
            <div className="flex justify-end gap-2">
              <Button variant="outline" size="sm" onClick={() => setConfirmando(false)} disabled={saving}>Cancelar</Button>
              <Button size="sm" disabled={saving} onClick={() => { void save('todos', draft, true); }}>
                {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Sí, aplicar a todos
              </Button>
            </div>
          </div>
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
            {tieneOverride ? (
              <Button variant="ghost" size="sm" disabled={saving} onClick={() => { void save('producto', null); }}>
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

import { Children, useEffect, useRef, useState, type ReactNode } from 'react';
import { ChevronLeft, ChevronRight, ImagePlus } from 'lucide-react';
import { Button } from '@/components/ui/button';

/** Vista previa compartida de alto fijo para los formularios multimedia. */
export default function VistaPreviaMedia({ children, label = 'Vista previa', height = 192 }: { children: ReactNode; label?: string; height?: number }) {
  const items = Children.toArray(children);
  const [selected, setSelected] = useState(0);
  const previousCount = useRef(items.length);
  const active = Math.max(0, Math.min(selected, items.length - 1));
  const touchStart = useRef<number | null>(null);

  useEffect(() => {
    if (items.length > previousCount.current) setSelected(items.length - 1);
    else setSelected((index) => Math.max(0, Math.min(index, items.length - 1)));
    previousCount.current = items.length;
  }, [items.length]);

  const move = (direction: number) => setSelected(Math.max(0, Math.min(active + direction, items.length - 1)));

  return (
    <div className="w-full min-w-0 overflow-hidden rounded-lg border bg-muted/20 p-2">
      <div className="mb-2 flex items-center justify-between gap-2">
        <span className="text-xs text-muted-foreground" aria-live="polite">
          {items.length ? `${label} ${active + 1} de ${items.length}` : 'Vista previa de imágenes'}
        </span>
        <div className="flex shrink-0 gap-1">
          <Button type="button" size="icon" variant="outline" className="h-7 w-7" aria-label="Imagen anterior" disabled={!active} onClick={() => move(-1)}>
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <Button type="button" size="icon" variant="outline" className="h-7 w-7" aria-label="Imagen siguiente" disabled={!items.length || active === items.length - 1} onClick={() => move(1)}>
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      </div>
      <div
        role="region"
        aria-roledescription="carrusel"
        aria-label={label}
        tabIndex={0}
        style={{ height, minHeight: height, maxHeight: height }}
        className="relative w-full overflow-hidden rounded-md focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary [&>div]:h-full [&_img]:h-full [&_img]:w-full [&_img]:object-contain [&_video]:h-full [&_video]:w-full [&_video]:object-contain"
        onKeyDown={(event) => {
          if (event.target !== event.currentTarget) return;
          if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
            event.preventDefault();
            move(event.key === 'ArrowRight' ? 1 : -1);
          }
        }}
        onTouchStart={(event) => { touchStart.current = event.touches[0]?.clientX ?? null; }}
        onTouchEnd={(event) => {
          if (touchStart.current === null) return;
          const distance = touchStart.current - (event.changedTouches[0]?.clientX ?? touchStart.current);
          if (Math.abs(distance) > 40) move(distance > 0 ? 1 : -1);
          touchStart.current = null;
        }}
      >
        {items.length ? items[active] : (
          <div className="flex w-full flex-col items-center justify-center gap-2 text-xs text-muted-foreground">
            <ImagePlus className="h-6 w-6" />
            Selecciona imágenes para verlas aquí
          </div>
        )}
      </div>
      <p className="mt-2 text-xs text-muted-foreground">{items.length > 1 ? 'Usa las flechas o desliza para cambiar de imagen.' : 'La vista previa mantiene su espacio al cargar.'}</p>
    </div>
  );
}

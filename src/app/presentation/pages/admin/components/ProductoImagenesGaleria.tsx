import { Children, useEffect, useRef, useState, type ReactNode } from 'react';
import { ChevronLeft, ChevronRight, ImagePlus } from 'lucide-react';
import { Button } from '@/components/ui/button';

/** Mantiene las imágenes en una sola fila sin aumentar el alto del formulario. */
export default function ProductoImagenesGaleria({ children }: { children: ReactNode }) {
  const items = Children.toArray(children);
  const track = useRef<HTMLDivElement>(null);
  const [canPrevious, setCanPrevious] = useState(false);
  const [canNext, setCanNext] = useState(false);

  useEffect(() => {
    const element = track.current;
    if (!element) return;
    const update = () => {
      setCanPrevious(element.scrollLeft > 1);
      setCanNext(element.scrollLeft + element.clientWidth < element.scrollWidth - 1);
    };
    const observer = new ResizeObserver(update);
    observer.observe(element);
    element.addEventListener('scroll', update, { passive: true });
    update();
    return () => {
      observer.disconnect();
      element.removeEventListener('scroll', update);
    };
  }, [items.length]);

  const move = (direction: number) => {
    const element = track.current;
    element?.scrollBy({
      left: direction * Math.max(120, element.clientWidth * 0.8),
      behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
    });
  };

  return (
    <div className="min-w-0 rounded-lg border bg-muted/20 p-2">
      <div className="mb-2 flex items-center justify-between gap-2">
        <span className="text-xs text-muted-foreground" aria-live="polite">
          {items.length ? `${items.length} imágenes · desliza para ver más` : 'Vista previa de imágenes'}
        </span>
        <div className="flex shrink-0 gap-1">
          <Button type="button" size="icon" variant="outline" className="h-7 w-7" aria-label="Ver imágenes anteriores" disabled={!canPrevious} onClick={() => move(-1)}>
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <Button type="button" size="icon" variant="outline" className="h-7 w-7" aria-label="Ver imágenes siguientes" disabled={!canNext} onClick={() => move(1)}>
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      </div>
      <div ref={track} role="region" aria-label="Imágenes del producto" tabIndex={0} className="flex h-32 min-w-0 snap-x snap-mandatory gap-2 overflow-x-auto overflow-y-hidden pb-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary">
        {items.length ? items.map((item, index) => (
          <div key={(item as { key?: string }).key ?? index} className="w-28 shrink-0 snap-start motion-safe:animate-in motion-safe:fade-in motion-safe:zoom-in-95 [&_img]:h-28 [&_img]:w-28">
            {item}
          </div>
        )) : (
          <div className="flex w-full flex-col items-center justify-center gap-2 text-xs text-muted-foreground">
            <ImagePlus className="h-6 w-6" />
            Selecciona imágenes para verlas aquí
          </div>
        )}
      </div>
    </div>
  );
}

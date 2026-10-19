import React from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import HeroBanner from '@/app/presentation/components/hero/HeroBanner';
import AboutUs from '@/app/presentation/components/about/AboutUs';
import AffiliateBanner from '@/app/presentation/components/affiliate/AffiliateBanner';

interface HomePreviewDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Ruta del home tal como la resuelven los componentes públicos. */
  homePath: string;
}

/**
 * Vista previa del home con el carrusel y los widgets reales (mismos componentes que la página
 * pública, consultando la ruta del home). Es solo de lectura: los clics se bloquean para no
 * disparar navegación ni atribuciones de referidos. Se actualiza sola cuando el admin guarda.
 */
export default function HomePreviewDialog({
  open,
  onOpenChange,
  homePath,
}: HomePreviewDialogProps): React.ReactElement {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[calc(100dvh-1rem)] w-[calc(100vw-1rem)] max-w-6xl overflow-x-hidden overflow-y-auto overscroll-contain p-4 sm:max-h-[calc(100dvh-2rem)] sm:p-6">
        <DialogHeader>
          <DialogTitle className="flex flex-wrap items-center gap-2">
            Vista previa del home
            <Badge variant="secondary" className="rounded-md">Ruta: {homePath}</Badge>
          </DialogTitle>
          <DialogDescription>
            Así se ve el carrusel y los widgets del home con la paleta activa.
          </DialogDescription>
        </DialogHeader>

        {/* Solo lectura: se bloquean los clics (CTA, enlaces, atribución de referidos). */}
        <div
          aria-label="Vista previa del home"
          className="pointer-events-none select-none overflow-hidden rounded-lg border border-border bg-background"
        >
          <HeroBanner previewPath={homePath} />
          <AboutUs previewPath={homePath} />
          <AffiliateBanner previewPath={homePath} />
        </div>
      </DialogContent>
    </Dialog>
  );
}

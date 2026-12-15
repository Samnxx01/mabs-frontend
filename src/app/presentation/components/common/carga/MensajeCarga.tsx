import type { ReactElement } from 'react';

/** Título, descripción e indicador de progreso de la pantalla de carga. */
export default function MensajeCarga({ titulo }: { titulo: string }): ReactElement {
    return (
        <div className="w-full space-y-6">
            <div className="space-y-2">
                <h1 className="text-2xl font-semibold text-foreground md:text-3xl">
                    {titulo}
                </h1>
                <p className="mx-auto max-w-md text-sm leading-6 text-muted-foreground">
                    Preparando contenido, colores y experiencia visual.
                </p>
            </div>

            <div className="mx-auto grid w-full max-w-sm gap-3">
                <div className="h-2.5 overflow-hidden rounded-full bg-muted/90 ring-1 ring-border/50">
                    <div className="h-full w-2/3 animate-loadingBar rounded-full bg-primary shadow-[0_0_18px_hsl(var(--primary)/0.45)]" />
                </div>
                <div className="grid grid-cols-3 gap-2 px-8">
                    <span className="h-1.5 rounded-full bg-primary/30" />
                    <span className="h-1.5 rounded-full bg-secondary/50" />
                    <span className="h-1.5 rounded-full bg-muted-foreground/20" />
                </div>
            </div>
        </div>
    );
}

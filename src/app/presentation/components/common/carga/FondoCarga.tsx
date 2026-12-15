import type { ReactElement } from 'react';

/** Velo, degradado y barra superior de la pantalla de carga. */
export default function FondoCarga({ mostrarVelo }: { mostrarVelo: boolean }): ReactElement {
    return (
        <>
            {mostrarVelo && <div className="absolute inset-0 bg-background/20 backdrop-blur-[3px]" />}
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_42%,hsl(var(--primary)/0.16),transparent_34%),linear-gradient(135deg,hsl(var(--background)/0.98),hsl(var(--muted)/0.72)_52%,hsl(var(--background)/0.96))]" />
            <div className="absolute inset-x-0 top-0 h-1 overflow-hidden bg-primary/10">
                <div className="h-full w-1/3 animate-loadingBar rounded-r-full bg-primary shadow-[0_0_28px_hsl(var(--primary)/0.65)]" />
            </div>
        </>
    );
}

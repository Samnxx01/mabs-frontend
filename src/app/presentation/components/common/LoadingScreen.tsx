import type { ReactElement } from 'react';
import { useLoadingScreen } from '@/app/hooks/publicas/useLoadingScreen';
import FondoCarga from '@/app/presentation/components/common/carga/FondoCarga';
import LogoCarga from '@/app/presentation/components/common/carga/LogoCarga';
import MensajeCarga from '@/app/presentation/components/common/carga/MensajeCarga';
import { ESTILOS_PANTALLA_CARGA } from '@/app/presentation/components/common/carga/estilosPantallaCarga';

/** Pantalla completa mientras se resuelve la vista. Solo compone: los datos y decisiones vienen del hook. */
export default function LoadingScreen(): ReactElement {
    const { imagenFondo, mostrarVelo, logoSrc, onLogoError, etiquetaModo, titulo } = useLoadingScreen();

    return (
        <div
            className="fixed inset-0 z-[1301] flex items-center justify-center overflow-hidden bg-background bg-center bg-cover px-5 text-center"
            style={{ backgroundImage: imagenFondo }}
        >
            <FondoCarga mostrarVelo={mostrarVelo} />

            <div className="relative z-10 flex w-full max-w-xl flex-col items-center">
                <div className="mb-6 flex items-center gap-2 rounded-full bg-background/80 px-4 py-2 text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground ring-1 ring-border/70 backdrop-blur-md">
                    <span className="h-2 w-2 rounded-full bg-primary animate-pulse" />
                    {etiquetaModo}
                </div>

                <LogoCarga src={logoSrc} onError={onLogoError} />
                <MensajeCarga titulo={titulo} />
            </div>

            <style>{ESTILOS_PANTALLA_CARGA}</style>
        </div>
    );
}

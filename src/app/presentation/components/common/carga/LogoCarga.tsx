import type { ReactElement } from 'react';
import ImagenDinamica from '@/app/presentation/components/common/ImagenDinamica';

interface LogoCargaProps {
    /** Logo ya resuelto; null mientras se consulta, si no hay o si falló al descargar. */
    src: string | null;
    onError: () => void;
}

/** Recuadro animado con el logo o su texto de espera. */
export default function LogoCarga({ src, onError }: LogoCargaProps): ReactElement {
    return (
        <div className="relative mb-7 flex h-40 w-40 items-center justify-center">
            <div className="absolute inset-0 rounded-[2rem] bg-primary/10 blur-2xl animate-softPulse" />
            <div className="absolute -inset-3 rounded-[2.4rem] border border-primary/15" />
            <div className="absolute -inset-3 rounded-[2.4rem] border-4 border-primary/10 border-t-primary animate-spin" />
            <div className="relative flex h-36 w-36 items-center justify-center rounded-[1.8rem] bg-background/90 shadow-2xl shadow-primary/20 ring-1 ring-primary/15 backdrop-blur-xl">
                {src ? (
                    <ImagenDinamica
                        src={src}
                        alt="Logo corporativo"
                        className="h-24 w-24 object-contain drop-shadow-sm"
                        onError={onError}
                    />
                ) : (
                    <p className="px-3 text-center text-sm font-semibold leading-snug text-muted-foreground">
                        Cargando logo
                    </p>
                )}
            </div>
        </div>
    );
}

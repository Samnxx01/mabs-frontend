import React from 'react';
import { Hash, Network, Settings2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

export type GeneradorEnlaceVentasToolbarProps = {
    onOpenParametrizacion?: () => void;
    onOpenSecuenciaWompi: () => void;
    onOpenParametrizarArbol: () => void;
    className?: string;
};

/**
 * Acciones auxiliares del generador de enlace (una sola instancia por pantalla).
 */
export default function GeneradorEnlaceVentasToolbar({
    onOpenParametrizacion,
    onOpenSecuenciaWompi,
    onOpenParametrizarArbol,
    className,
}: GeneradorEnlaceVentasToolbarProps): React.ReactElement {
    return (
        <div className={cn('flex flex-wrap gap-2 shrink-0', className)}>
            {onOpenParametrizacion && <Button type="button" variant="outline" className="gap-2" onClick={onOpenParametrizacion}><Settings2 className="h-4 w-4" />Parametrizar enlace</Button>}
            <Button
                type="button"
                variant="outline"
                className="gap-2"
                onClick={onOpenSecuenciaWompi}
            >
                <Hash className="h-4 w-4" />
                Secuencia Wompi
            </Button>
            <Button
                type="button"
                variant="outline"
                className="gap-2"
                onClick={onOpenParametrizarArbol}
            >
                <Network className="h-4 w-4" />
                Parametrizar árbol
            </Button>
        </div>
    );
}

import { useState } from 'react';
import { Settings2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import ModeloNegocioModal from './components/ModeloNegocioModal';

/** Acceso al gestor (modal) de contenidos de la página pública /modelo-negocio. */
export default function ParametrizacionModeloNegocio() {
    const [open, setOpen] = useState(false);

    return (
        <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-muted-foreground">
                Crea, modifica, activa o elimina los contenidos que se muestran en /modelo-negocio.
            </p>
            <Button type="button" onClick={() => setOpen(true)}>
                <Settings2 className="mr-2 h-4 w-4" /> Administrar contenidos
            </Button>
            <ModeloNegocioModal open={open} onClose={() => setOpen(false)} />
        </div>
    );
}

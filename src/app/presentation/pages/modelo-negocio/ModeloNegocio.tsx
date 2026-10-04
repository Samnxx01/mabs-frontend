import { useCallback, useEffect, useState } from 'react';
import { obtenerModeloNegocioPublico, type ModeloNegocioContenido } from '@/app/services/modeloNegocioService';
import ModeloNegocioVista from './components/ModeloNegocioVista';
import { useContenidoPublicoEnVivo } from '@/app/realtime/contenidoPublicoRealtime';

export default function ModeloNegocio() {
    const [contenido, setContenido] = useState<ModeloNegocioContenido | null>(null);

    const cargar = useCallback(() => {
        obtenerModeloNegocioPublico()
            .then((res) => { if (res?.contenido) setContenido(res.contenido); })
            .catch(() => { /* sin contenido: se conserva lo que ya se muestra */ });
    }, []);

    useEffect(() => { cargar(); }, [cargar]);

    // El admin guardó cambios: se vuelve a pedir el contenido en silencio, sin recargar ni avisar.
    useContenidoPublicoEnVivo('modelo-negocio', cargar);

    if (!contenido) return <div className="min-h-screen bg-background" />;

    return <ModeloNegocioVista contenido={contenido} />;
}

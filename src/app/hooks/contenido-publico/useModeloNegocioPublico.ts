/** Estado y coordinación de ModeloNegocio; conserva consultas, efectos y acciones vigentes. */
import { useCallback, useEffect, useState } from 'react';
import { obtenerModeloNegocioPublico, type ModeloNegocioContenido } from '@/app/services/modeloNegocioService';
import { useContenidoPublicoEnVivo } from '@/app/realtime/contenidoPublicoRealtime';


export function useModeloNegocioPublico() {
    const [contenido, setContenido] = useState<ModeloNegocioContenido | null>(null);

    const cargar = useCallback(() => {
        obtenerModeloNegocioPublico()
            .then((res) => { if (res?.contenido) setContenido(res.contenido); })
            .catch(() => { /* sin contenido: se conserva lo que ya se muestra */ });
    }, []);

    useEffect(() => { cargar(); }, [cargar]);

    // El admin guardó cambios: se vuelve a pedir el contenido en silencio, sin recargar ni avisar.
    useContenidoPublicoEnVivo('modelo-negocio', cargar);


    
    return { contenido };
}

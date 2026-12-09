import { useCallback, useEffect, useState } from 'react';
import { obtenerModeloNegocioPublico, type ModeloNegocioContenido } from '@/app/services/modeloNegocioService';
import ModeloNegocioVista from './components/ModeloNegocioVista';
import { useContenidoPublicoEnVivo } from '@/app/realtime/contenidoPublicoRealtime';
import AffiliateBanner from '@/app/presentation/components/affiliate/AffiliateBanner';
import { getGovernedPublicHomePath } from '@/app/services/governedNavigation';

/** Banner que se muestra mientras no haya una publicidad de tipo BANNER activa. */
const BANNER_AFILIADOS_RESPALDO = {
    badge: 'Programa de Afiliados',
    titulo: 'Transforma tu Pasión en Ganancias',
    descripcion: '¿Te encanta el maquillaje y sueñas con tener tu propio negocio? Únete a nuestro programa de afiliados y obtén comisiones atractivas, capacitación constante y acceso a productos de éxito.',
    ctaText: 'Quiero Unirme',
    imagen: '/assets/images/banner.jpg',
};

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

    return (
        <ModeloNegocioVista
            contenido={contenido}
            trasResumen={<AffiliateBanner rutaRespaldo={getGovernedPublicHomePath()} respaldo={BANNER_AFILIADOS_RESPALDO} />}
        />
    );
}

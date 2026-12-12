import { useModeloNegocio } from '@/app/hooks/contenido/useModeloNegocio';
import ModeloNegocioVista from './components/ModeloNegocioVista';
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
    const contenido = useModeloNegocio();

    if (!contenido) return <div className="min-h-screen bg-background" />;

    return (
        <ModeloNegocioVista
            contenido={contenido}
            alFinal={<AffiliateBanner rutaRespaldo={getGovernedPublicHomePath()} respaldo={BANNER_AFILIADOS_RESPALDO} />}
        />
    );
}

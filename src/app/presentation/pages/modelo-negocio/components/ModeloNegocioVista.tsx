import { Fragment } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { urlImagenBanner, type ModeloNegocioBanner, type ModeloNegocioContenido } from '@/app/services/modeloNegocioService';
import VideoYoutube from './VideoYoutube';
import AffiliateBanner from '@/app/presentation/components/affiliate/AffiliateBanner';

/** Resalta con <strong> los fragmentos escritos como **texto** en el admin. */
const renderTextoEnriquecido = (texto: string) =>
    texto.split('**').map((parte, i) =>
        i % 2 === 1
            ? <strong key={i} className="text-foreground">{parte}</strong>
            : <Fragment key={i}>{parte}</Fragment>,
    );

/** Lo que muestra el banner en cada campo que la parametrización deje vacío. */
export const BANNER_RESPALDO: ModeloNegocioBanner = {
    badge: 'Programa de Afiliados',
    titulo: 'Transforma tu Pasión en Ganancias',
    descripcion: '¿Te encanta el maquillaje y sueñas con tener tu propio negocio? Únete a nuestro programa de afiliados y obtén comisiones atractivas, capacitación constante y acceso a productos de éxito.',
    textoBoton: 'Quiero Unirme',
    imagen: '/assets/images/banner.jpg',
};

/** Posición predeterminada del botón sobre la imagen: abajo al centro. */
export const POSICION_BOTON = { botonX: 50, botonY: 95 };

/** Completa los campos vacíos del banner; lo usan la página pública y la vista previa del admin. */
export const resolverBannerFinal = (banner?: ModeloNegocioBanner) => ({
    badge: banner?.badge || BANNER_RESPALDO.badge,
    titulo: banner?.titulo || BANNER_RESPALDO.titulo,
    descripcion: banner?.descripcion || BANNER_RESPALDO.descripcion,
    textoBoton: banner?.textoBoton || BANNER_RESPALDO.textoBoton,
    imagen: urlImagenBanner(banner?.imagen || BANNER_RESPALDO.imagen),
    imagenModo: banner?.imagenModo,
    ajusteImagen: banner?.ajusteImagen,
    sobreImagen: banner?.sobreImagen,
    botonX: banner?.botonX ?? POSICION_BOTON.botonX,
    botonY: banner?.botonY ?? POSICION_BOTON.botonY,
});

/** Render puro del contenido de /modelo-negocio; lo usan la página pública y el previsualizador del admin. */
export default function ModeloNegocioVista({ contenido, compacto = false }: { contenido: ModeloNegocioContenido; compacto?: boolean }) {
    const { hero, resumen, flujo, banner } = contenido;
    const bannerFinal = resolverBannerFinal(banner);

    return (
        <div className={compacto ? 'bg-background' : 'min-h-screen bg-background'}>
            {/* Hero Section */}
            <section className="relative bg-gradient-to-br from-primary/10 via-background to-background py-20 md:py-32">
                <div className="container mx-auto px-4 max-w-5xl">
                    <div className="text-center space-y-6">
                        {hero.badge && (
                            <Badge variant="secondary" className="mb-4 text-sm px-4 py-1">
                                {hero.badge}
                            </Badge>
                        )}
                        <h1 className="text-4xl md:text-6xl font-bold text-foreground tracking-tight">
                            {hero.tituloLinea1}
                            {hero.tituloLinea2 && (
                                <span className="block text-primary mt-2">{hero.tituloLinea2}</span>
                            )}
                        </h1>
                        {hero.subtitulo && (
                            <p className="text-xl md:text-2xl text-muted-foreground max-w-3xl mx-auto">
                                {hero.subtitulo}
                            </p>
                        )}
                        <VideoYoutube url={hero.videoUrl} titulo={hero.tituloLinea1} />
                    </div>
                </div>
            </section>

            {/* Resumen Ejecutivo */}
            {resumen.parrafos.length > 0 && (
                <section className="py-16 md:py-24">
                    <div className="container mx-auto px-4 max-w-4xl">
                        <Card className="bg-card border-2 border-primary/20">
                            <CardContent className="p-8">
                                {resumen.titulo && (
                                    <h2 className="text-2xl md:text-3xl font-bold text-foreground mb-4">
                                        {resumen.titulo}
                                    </h2>
                                )}
                                <div className="space-y-4 text-muted-foreground leading-relaxed">
                                    {resumen.parrafos.map((p, i) => (
                                        <p key={i}>{renderTextoEnriquecido(p.texto)}</p>
                                    ))}
                                </div>
                            </CardContent>
                        </Card>
                    </div>
                </section>
            )}

            {/* Flujo económico */}
            {flujo.pasos.length > 0 && (
                <section className="py-16 md:py-24">
                    <div className="container mx-auto px-4 max-w-4xl">
                        <div className="text-center mb-12">
                            {flujo.titulo && (
                                <h2 className="text-3xl md:text-4xl font-bold text-foreground mb-4">{flujo.titulo}</h2>
                            )}
                            {flujo.subtitulo && <p className="text-lg text-muted-foreground">{flujo.subtitulo}</p>}
                        </div>

                        <div className="space-y-4">
                            {flujo.pasos.map((item, index) => (
                                <Card key={index} className="bg-card border-l-4 border-l-primary">
                                    <CardContent className="p-6">
                                        <div className="flex items-start gap-4">
                                            <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                                                <span className="text-primary font-bold">{index + 1}</span>
                                            </div>
                                            <div>
                                                <h3 className="font-semibold text-foreground mb-1">{item.titulo}</h3>
                                                <p className="text-sm text-muted-foreground">{item.descripcion}</p>
                                            </div>
                                        </div>
                                    </CardContent>
                                </Card>
                            ))}
                        </div>
                    </div>
                </section>
            )}

            {/* Banner final, siempre lo último antes del footer. En la previsualización el botón no navega. */}
            <AffiliateBanner key={bannerFinal.imagen} contenidoFijo={bannerFinal} onCtaClick={compacto ? () => undefined : undefined} />
        </div>
    );
}

import './aboutUsWidget.css';
import ImagenDinamica from '@/app/presentation/components/common/ImagenDinamica';
import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { X } from 'lucide-react';
import { richTextToPlain } from '@/app/utils/sanitizeRichText';
import type { PublicidadPosicion, TipoPublicidadVisual } from '@/app/services/contenidoDestacadoService';
import type { AboutUsContenido } from './AboutUsView';
import { sanitizeRichText } from '@/app/utils/sanitizeRichText';

interface AboutUsWidgetProps {
    contenido: AboutUsContenido;
    onBotonClick?: () => void;
    /** Anclaje y ancho máximo parametrizados en el tipo de publicidad. */
    visual: TipoPublicidadVisual;
}

/**
 * Anclaje en pantallas medianas en adelante. En móvil la tarjeta flotante se
 * fija abajo ocupando el ancho disponible, que es lo cómodo en un teléfono.
 */
const CLASES_POSICION: Record<PublicidadPosicion, string> = {
    SUPERIOR_IZQUIERDA: 'sm:top-4 sm:bottom-auto sm:left-4 sm:right-auto sm:translate-x-0 sm:translate-y-0',
    SUPERIOR_CENTRO: 'sm:top-4 sm:bottom-auto sm:left-1/2 sm:right-auto sm:-translate-x-1/2 sm:translate-y-0',
    SUPERIOR_DERECHA: 'sm:top-4 sm:bottom-auto sm:right-4 sm:left-auto sm:translate-x-0 sm:translate-y-0',
    CENTRO_IZQUIERDA: 'sm:top-1/2 sm:bottom-auto sm:left-4 sm:right-auto sm:translate-x-0 sm:-translate-y-1/2',
    CENTRO: 'sm:top-1/2 sm:bottom-auto sm:left-1/2 sm:right-auto sm:-translate-x-1/2 sm:-translate-y-1/2',
    CENTRO_DERECHA: 'sm:top-1/2 sm:bottom-auto sm:right-4 sm:left-auto sm:translate-x-0 sm:-translate-y-1/2',
    INFERIOR_IZQUIERDA: 'sm:bottom-4 sm:top-auto sm:left-4 sm:right-auto sm:translate-x-0 sm:translate-y-0',
    INFERIOR_CENTRO: 'sm:bottom-4 sm:top-auto sm:left-1/2 sm:right-auto sm:-translate-x-1/2 sm:translate-y-0',
    INFERIOR_DERECHA: 'sm:bottom-4 sm:top-auto sm:right-4 sm:left-auto sm:translate-x-0 sm:translate-y-0',
};

/** Base en móvil: pegada al borde inferior y ocupando el ancho de la pantalla. */
const POSICION_MOVIL = 'inset-x-3 bottom-3';

/**
 * Tarjeta de contenido. Flotando usa un layout vertical compacto; plasmada
 * reparte el ancho: contenido a la izquierda e imagen a la derecha.
 */
export default function AboutUsWidget({
    contenido,
    onBotonClick,
    visual,
}: AboutUsWidgetProps): React.ReactElement | null {
    const [cerrado, setCerrado] = useState(false);
    const [imagenFallida, setImagenFallida] = useState(false);

    // Al cambiar la imagen se reinicia el fallo previo (ajuste durante el render, sin efecto).
    const [imagenPrevia, setImagenPrevia] = useState(contenido.imagen);
    if (imagenPrevia !== contenido.imagen) {
        setImagenPrevia(contenido.imagen);
        setImagenFallida(false);
    }
    if (cerrado) return null;

    const flotante = visual.flotante !== false;
    const cerrable = visual.cerrable !== false;
    const ancho = visual.ancho || '22rem';
    const hayImagen = contenido.imagenModo !== 'TEXTO' && Boolean(contenido.imagen) && !imagenFallida;
    const responsive = contenido.bannerResponsive;
    const estilo = {
        '--banner-ancho-movil': responsive?.movil?.ancho ? `${responsive.movil.ancho}%` : flotante ? 'auto' : '100%',
        '--banner-ancho-pc': responsive?.escritorio?.ancho ? `${responsive.escritorio.ancho}%` : '100%',
        '--banner-maximo-movil': responsive?.movil?.ancho ? '100%' : ancho,
        '--banner-maximo-pc': responsive?.escritorio?.ancho ? '100%' : ancho,
        ...(responsive?.movil?.alto ? { '--banner-alto-movil': `${responsive.movil.alto}px` } : {}),
        ...(responsive?.escritorio?.alto ? { '--banner-alto-pc': `${responsive.escritorio.alto}px` } : {}),
    } as React.CSSProperties;

    const clasesContenedor = flotante
        ? `fixed z-50 ${POSICION_MOVIL} sm:inset-x-auto ${CLASES_POSICION[visual.posicion || 'INFERIOR_DERECHA'] || CLASES_POSICION.INFERIOR_DERECHA}`
        : 'mx-auto';

    const botonCerrar = cerrable ? (
        <Button
            id="btn-cerrar-widget-publicidad"
            type="button"
            variant="ghost"
            size="icon"
            className="h-6 w-6 shrink-0"
            onClick={() => setCerrado(true)}
            aria-label="Cerrar"
        >
            <X className="h-4 w-4" />
        </Button>
    ) : null;

    const imagen = hayImagen ? (
        <ImagenDinamica
            src={contenido.imagen}
            alt={richTextToPlain(contenido.tituloHtml)}
            className={`${flotante ? 'mt-2 h-24 w-full px-3 sm:h-32 sm:px-4' : 'h-32 w-full sm:h-40 md:h-48 lg:h-56'} ${contenido.ajusteImagen === 'COVER' ? 'object-cover' : 'object-contain'}`}
            onError={() => setImagenFallida(true)}
        />
    ) : null;

    const textos = (
        <div className={flotante ? 'space-y-2 p-3 sm:space-y-3 sm:p-4' : 'space-y-3'}>
            {contenido.tituloHtml ? (
                <h2
                    className={flotante
                        ? 'text-sm font-bold leading-tight text-foreground sm:text-base md:text-lg'
                        : 'text-base font-bold leading-tight text-foreground sm:text-lg md:text-xl'}
                    dangerouslySetInnerHTML={{ __html: sanitizeRichText(contenido.tituloHtml) }}
                />
            ) : null}

            {contenido.descripcionHtml ? (
                <div
                    className={flotante
                        ? 'line-clamp-3 text-xs text-muted-foreground sm:line-clamp-4 sm:text-sm'
                        : 'text-xs text-muted-foreground sm:text-sm'}
                    dangerouslySetInnerHTML={{ __html: sanitizeRichText(contenido.descripcionHtml) }}
                />
            ) : null}

            {contenido.botonTexto ? (
                <Button
                    id="btn-cta-widget-publicidad"
                    type="button"
                    onClick={onBotonClick}
                    className={flotante
                        ? 'h-auto max-w-full whitespace-normal break-words w-full rounded-full text-xs font-semibold sm:text-sm'
                        : 'h-auto max-w-full whitespace-normal break-words w-full rounded-full text-xs font-semibold sm:w-auto sm:px-8 sm:text-sm'}
                    size="sm"
                >
                    {contenido.botonTexto}
                </Button>
            ) : null}
        </div>
    );

    const fondoCompleto = contenido.imagenModo === 'FONDO' && hayImagen;
    const tarjeta = (
        <aside
            className={`publicidad-widget ${clasesContenedor} ${flotante ? '' : 'relative'} overflow-hidden rounded-xl border border-border bg-card shadow-xl`}
            // El ancho configurado solo acota en pantallas grandes; abajo manda el viewport.
            style={estilo}
            role="complementary"
            aria-label={richTextToPlain(contenido.tituloHtml)}
        >
            {fondoCompleto ? (
                <div className="publicidad-widget__fondo relative">
                    <ImagenDinamica src={contenido.imagen} alt={richTextToPlain(contenido.tituloHtml)}
                        className={`absolute inset-0 h-full w-full ${contenido.ajusteImagen === 'CONTAIN' ? 'object-contain' : 'object-cover'}`} onError={() => setImagenFallida(true)} />
                    {cerrable ? <div className="absolute right-2 top-2 z-10 rounded-full bg-card/90">{botonCerrar}</div> : null}
                    <div className="publicidad-widget__overlay relative flex items-end p-4 sm:p-6">
                        {responsive?.mostrarTextos ? <div className="w-full max-w-2xl rounded-lg bg-card/90 p-4 backdrop-blur-sm">
                            {contenido.badge ? <Badge variant="outline" className="mb-3">{contenido.badge}</Badge> : null}
                            {textos}
                        </div> : contenido.botonTexto ? <Button type="button" onClick={onBotonClick}
                            className="h-auto max-w-full whitespace-normal rounded-lg px-8 py-2 text-sm font-semibold shadow-lg">
                            {contenido.botonTexto}
                        </Button> : null}
                    </div>
                </div>
            ) : flotante ? (
                <div className="publicidad-widget__contenido">
                    <div className="flex items-start justify-between gap-2 p-3 pb-0 sm:p-4 sm:pb-0">
                        {contenido.badge ? (
                            <Badge variant="outline" className="border-primary/20 bg-primary/20 text-primary text-xs font-semibold hover:bg-primary/20">
                                {contenido.badge}
                            </Badge>
                        ) : <span />}
                        {botonCerrar}
                    </div>
                    {imagen}
                    {textos}
                </div>
            ) : (
                <div className="publicidad-widget__contenido p-4 sm:p-6">
                    {cerrable ? (
                        <div className="absolute right-2 top-2 z-10">{botonCerrar}</div>
                    ) : null}

                    {/* Contenido a la izquierda, imagen a la derecha */}
                    <div className="flex flex-col gap-4 md:flex-row md:items-center md:gap-8">
                        <div className="min-w-0 flex-1 space-y-3 order-2 md:order-1">
                            {contenido.badge ? (
                                <Badge variant="outline" className="border-primary/20 bg-primary/20 text-primary text-xs font-semibold hover:bg-primary/20">
                                    {contenido.badge}
                                </Badge>
                            ) : null}
                            {textos}
                        </div>

                        {hayImagen ? (
                            <div className="order-1 w-full shrink-0 md:order-2 md:w-2/5 lg:w-1/3">
                                {imagen}
                            </div>
                        ) : null}
                    </div>
                </div>
            )}
        </aside>
    );

    // Plasmada: se integra en el flujo de la página, dentro del contenedor central.
    if (!flotante) {
        return (
            <section className="bg-background py-6 sm:py-8">
                <div className="container mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                    {tarjeta}
                </div>
            </section>
        );
    }

    return tarjeta;
}

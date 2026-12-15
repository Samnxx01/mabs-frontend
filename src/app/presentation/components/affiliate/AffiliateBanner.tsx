import type { BannerFijo } from '@/app/types/contenido-publico/contenidoPublico';
export type { BannerFijo } from '@/app/types/contenido-publico/contenidoPublico';
import { useAffiliateBanner } from '@/app/hooks/contenido-publico/useAffiliateBanner';
import Precarga from '@/app/presentation/components/common/Precarga';

import ImagenDinamica from '@/app/presentation/components/common/ImagenDinamica';

import React from 'react';

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ArrowRight, Loader2 } from "lucide-react";

import type { AffiliateBannerProps } from '@/types/components';

import { sanitizeRichText, richTextToPlain } from '@/app/utils/sanitizeRichText';

/** Contenido del banner administrado desde el panel de Publicidad. */

/** Contenido entregado por quien monta el banner (p. ej. la parametrización de Modelo de Negocio). */

/** Compara rutas ignorando barra final, para validar el destino parametrizado. */

export default function AffiliateBanner({
    title,
    description,
    ctaText,
    onCtaClick,
    previewPath,
    contenidoFijo,
    onUbicarBoton,
}: AffiliateBannerProps & {
    previewPath?: string;
    contenidoFijo?: BannerFijo;
    /** Solo en la vista previa del admin: habilita acomodar el botón arrastrándolo. */
    onUbicarBoton?: (x: number, y: number) => void;
} = {}): React.ReactElement | null {
    const { loading, setImagenFallida, arrastreBoton, contenido, handleCtaClick, tituloHtml, descripcionHtml, textoBoton, imagen, hayImagen } = useAffiliateBanner({ title, description, ctaText, onCtaClick, previewPath, contenidoFijo, onUbicarBoton });
    // Sin contenido administrado el banner no se muestra: nada queda quemado.
    if (!richTextToPlain(tituloHtml) && !richTextToPlain(descripcionHtml)) {
        return null;
    }

    const boton = textoBoton ? (
        <Button
            id="btn-cta-banner-afiliados"
            onClick={() => void handleCtaClick()}
            disabled={loading}
            className="h-auto rounded-lg px-6 py-3 text-base font-semibold"
        >
            {loading ? (
                <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    <Precarga variante="linea" mensaje="Validando enlace" />
                </>
            ) : (
                <>
                    {textoBoton}
                    <ArrowRight className="ml-2 h-4 w-4" />
                </>
            )}
        </Button>
    ) : null;

    const textos = (
        <>
            {contenido?.badge ? (
                <Badge
                    className="mb-2 border-primary/20 bg-primary/20 font-semibold text-primary transition-colors hover:bg-primary/30"
                    variant="outline"
                >
                    {contenido.badge}
                </Badge>
            ) : null}

            {tituloHtml ? (
                <h2
                    className="text-2xl font-extrabold leading-tight text-foreground dark:text-foreground sm:text-3xl md:text-4xl"
                    dangerouslySetInnerHTML={{ __html: sanitizeRichText(tituloHtml) }}
                />
            ) : null}

            {descripcionHtml ? (
                <div
                    className="mx-auto max-w-xl pb-4 text-sm text-muted-foreground dark:text-muted-foreground sm:text-base md:mx-0"
                    dangerouslySetInnerHTML={{ __html: sanitizeRichText(descripcionHtml) }}
                />
            ) : null}
        </>
    );

    // Imagen ocupando todo el banner.
    if (contenidoFijo?.imagenModo === 'COMPLETA' && hayImagen) {
        const sobreImagen = contenidoFijo.sobreImagen ?? 'NADA';
        const { botonX = 50, botonY = 95 } = contenidoFijo;
        const fondo = (
            <ImagenDinamica
                src={imagen}
                alt={richTextToPlain(tituloHtml)}
                className={contenidoFijo.ajusteImagen === 'COVER'
                    ? 'h-[320px] w-full object-cover sm:h-[440px] md:h-[520px]'
                    : 'block h-auto w-full'}
                onError={() => setImagenFallida(true)}
            />
        );

        return (
            <div className="bg-background py-12 md:py-24">
                <div className="container mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                    {/* Imagen y contenido comparten celda: si el texto es más alto, el bloque crece y nada se corta. */}
                    <div className="grid overflow-hidden rounded-xl bg-card shadow-2xl [&>*]:col-start-1 [&>*]:row-start-1">
                        {sobreImagen === 'NADA' ? (
                            <button
                                type="button"
                                id="btn-cta-banner-afiliados"
                                onClick={() => void handleCtaClick()}
                                disabled={loading}
                                aria-label={textoBoton || richTextToPlain(tituloHtml)}
                                className="block w-full cursor-pointer disabled:cursor-wait"
                            >
                                {fondo}
                            </button>
                        ) : fondo}

                        {sobreImagen === 'BOTON' ? (
                            <div className={`relative ${arrastreBoton ? 'cursor-move touch-none' : ''}`} {...arrastreBoton}>
                                {/* En pantallas pequeñas el botón se reduce para no tapar la imagen. */}
                                <div
                                    className="absolute w-max max-w-full [&_button]:px-3 [&_button]:py-1.5 [&_button]:text-xs sm:[&_button]:px-6 sm:[&_button]:py-3 sm:[&_button]:text-base"
                                    style={{ left: `${botonX}%`, top: `${botonY}%`, transform: `translate(-${botonX}%, -${botonY}%)` }}
                                >
                                    {boton}
                                </div>
                            </div>
                        ) : null}

                        {sobreImagen === 'TEXTOS' ? (
                            <div className="m-3 max-w-xl space-y-4 self-end rounded-lg bg-card/90 p-5 backdrop-blur-sm sm:m-6">
                                {textos}
                                {boton}
                            </div>
                        ) : null}
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="bg-background py-12 md:py-24">
            <div className="container mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                <div
                    className={`grid grid-cols-1 items-center gap-8 overflow-hidden rounded-xl bg-card shadow-2xl dark:bg-card md:gap-12 ${hayImagen ? 'md:grid-cols-2' : ''}`}
                >
                    {hayImagen ? (
                        <div className="order-1 h-[250px] w-full min-h-[250px] bg-muted/50 sm:h-[350px] md:h-full md:min-h-[450px]">
                            <ImagenDinamica
                                src={imagen}
                                alt={richTextToPlain(tituloHtml)}
                                className="h-full w-full object-cover"
                                onError={() => setImagenFallida(true)}
                            />
                        </div>
                    ) : null}

                    <div className="order-2 space-y-4 p-6 text-center md:p-12 md:text-left">
                        {textos}
                        {boton}
                    </div>
                </div>
            </div>
        </div>
    );
}

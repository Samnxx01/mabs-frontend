import { Silueta } from '@/app/presentation/components/common/Precarga';
import Precarga from '@/app/presentation/components/common/Precarga';
import ImagenDinamica from '@/app/presentation/components/common/ImagenDinamica';
import React from "react";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ArrowRight, Loader2 } from "lucide-react";

import { useAffiliateBanner, type OpcionesAffiliateBanner } from '@/app/hooks/contenido/useAffiliateBanner';
import { sanitizeRichText, richTextToPlain } from "@/app/utils/sanitizeRichText";

export type { BannerRespaldo } from '@/app/services/affiliateBannerService';

export default function AffiliateBanner(props: OpcionesAffiliateBanner = {}): React.ReactElement | null {
    const {
        loading,
        tituloHtml,
        descripcionHtml,
        textoBoton,
        imagen,
        badge,
        vacio,
        ocultar,
        hayImagen,
        marcarImagenFallida,
        handleCtaClick,
    } = useAffiliateBanner(props);

    if (vacio) {
        if (ocultar) return null;
        // Mientras se consulta se reserva el espacio para que lo de abajo no salte.
        return (
            <div className="bg-background py-12 md:py-24" aria-busy="true">
                <div className="container mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                    <Silueta className="h-[560px] w-full !rounded-xl md:h-[420px]" />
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
                                onError={marcarImagenFallida}
                            />
                        </div>
                    ) : null}

                    <div className="order-2 space-y-4 p-6 text-center md:p-12 md:text-left">
                        {badge ? (
                            <Badge
                                className="mb-2 border-primary/20 bg-primary/20 font-semibold text-primary transition-colors hover:bg-primary/30"
                                variant="outline"
                            >
                                {badge}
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

                        {textoBoton ? (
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
                        ) : null}
                    </div>
                </div>
            </div>
        </div>
    );
}

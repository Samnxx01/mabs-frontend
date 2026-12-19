import React from 'react';
import { useEncabezado } from './useEncabezado';

/** Título centrado, línea divisoria y párrafo administrados desde Publicidad (tipo ENCABEZADO). */
export default function EncabezadoDestacado(): React.ReactElement | null {
    const encabezado = useEncabezado();

    if (!encabezado) return null;

    return (
        <div className="mx-auto mb-16 max-w-4xl text-center">
            {encabezado.tituloHtml ? (
                <h2
                    className="texto-enriquecido texto-enriquecido--titulo text-2xl font-normal leading-snug text-foreground md:text-4xl md:leading-snug [&_b]:font-bold [&_strong]:font-bold"
                    dangerouslySetInnerHTML={{ __html: encabezado.tituloHtml }}
                />
            ) : null}

            <div className="mx-auto my-4 h-px w-36 bg-border" aria-hidden="true" />

            {encabezado.descripcionHtml ? (
                <div
                    className="texto-enriquecido texto-enriquecido--cuerpo mx-auto max-w-3xl text-sm leading-relaxed text-muted-foreground md:text-base md:leading-relaxed"
                    dangerouslySetInnerHTML={{ __html: encabezado.descripcionHtml }}
                />
            ) : null}
        </div>
    );
}

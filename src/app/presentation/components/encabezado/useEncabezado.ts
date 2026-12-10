import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { useContenidoPublicoEnVivo } from '@/app/realtime/contenidoPublicoRealtime';
import {
    obtenerPublicidadesActivas,
    obtenerTiposPublicidad,
    type PublicidadModal,
} from '@/app/services/contenidoDestacadoService';
import { richTextToPlain, sanitizeRichText } from '@/app/utils/sanitizeRichText';

export interface Encabezado {
    tituloHtml: string;
    descripcionHtml: string;
}

/**
 * Texto de tipo ENCABEZADO publicado para la ruta actual (el de mayor prioridad).
 * Sin registros devuelve null: no hay textos por defecto en el código.
 */
export function useEncabezado(): Encabezado | null {
    const { pathname } = useLocation();
    const [version, setVersion] = useState(0);
    useContenidoPublicoEnVivo('home-contenido', () => setVersion((v) => v + 1));
    const [encabezado, setEncabezado] = useState<Encabezado | null>(null);

    useEffect(() => {
        let activo = true;

        const cargar = async (): Promise<void> => {
            const tipos = await obtenerTiposPublicidad();
            const esEncabezado = (codigo?: string): boolean =>
                tipos.find((tipo) => tipo.codigo === codigo)?.visual?.render === 'ENCABEZADO'
                || codigo === 'ENCABEZADO';

            const consultar = async (comoVisitante: boolean): Promise<PublicidadModal[]> =>
                (await obtenerPublicidadesActivas({ path: pathname, seccionPath: pathname, comoVisitante }))
                    .filter((item) => item.estado && esEncabezado(item.presentacion));

            let lista = await consultar(false);
            if (!lista.length) lista = await consultar(true);
            if (!activo) return;

            setEncabezado(lista
                .map((item) => ({
                    tituloHtml: sanitizeRichText(item.tittle),
                    descripcionHtml: sanitizeRichText(item.body),
                }))
                .find((item) => richTextToPlain(item.tituloHtml) || richTextToPlain(item.descripcionHtml)) ?? null);
        };

        cargar().catch((error) => {
            console.error('No se pudo cargar el encabezado de la página:', error);
            if (activo) setEncabezado(null);
        });

        return () => {
            activo = false;
        };
    }, [pathname, version]);

    return encabezado;
}

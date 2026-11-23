import { useImagenPrecargada } from '@/app/hooks/useImagenPrecargada';
import { useEffect, useRef, useState } from 'react';
import { useContenidoPublicoEnVivo } from '@/app/realtime/contenidoPublicoRealtime';
import { useLocation, useNavigate } from 'react-router-dom';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { getGovernedTiendaPath, isGovernedPathDisabled } from '@/app/services/governedNavigation';
import {
    getPublicidadImageUrl,
    obtenerPublicidadModalActiva,
    obtenerTiposPublicidad,
    type PublicidadModal,
} from '@/app/services/contenidoDestacadoService';
import type { WelcomeModalProps } from '@/types/components';
import { sanitizeRichText, richTextToPlain } from '@/app/utils/sanitizeRichText';

interface ModalContent {
    /** HTML con los estilos parametrizados desde el panel. */
    titleHtml: string;
    /** Texto sin formato para el titulo accesible y las validaciones. */
    titlePlain: string;
    subtitle: string;
    bodyHtml: string;
    bodyPlain: string;
    price: string;
    buttonText: string;
    buttonLink: string;
    imageUrl: string;
}

const toModalContent = (publicidad: PublicidadModal): ModalContent => ({
    titleHtml: sanitizeRichText(publicidad.tittle),
    titlePlain: richTextToPlain(publicidad.tittle),
    subtitle: String(publicidad.subtittle || '').trim(),
    bodyHtml: sanitizeRichText(publicidad.body),
    bodyPlain: richTextToPlain(publicidad.body),
    price: publicidad.price ? String(publicidad.price) : '',
    buttonText: richTextToPlain(publicidad.buttonText),
    buttonLink: String(publicidad.buttonLink || '').trim(),
    imageUrl: getPublicidadImageUrl(publicidad),
});

export default function WelcomeModal({
    open: controlledOpen,
    onClose,
}: Partial<WelcomeModalProps> = {}): React.ReactElement {
    const navigate = useNavigate();
    const location = useLocation();
    const [internalOpen, setInternalOpen] = useState<boolean>(false);
    const [modalContent, setModalContent] = useState<ModalContent | null>(null);
    const fondoListo = useImagenPrecargada(modalContent?.imageUrl);

    const isOpen = controlledOpen !== undefined ? controlledOpen : internalOpen;

    // Cuando el admin guarda cambios se vuelve a pedir el contenido sin recargar la página.
    const [versionContenido, setVersionContenido] = useState(0);
    useContenidoPublicoEnVivo('home-contenido', () => setVersionContenido((v) => v + 1));
    const ultimaFirmaRef = useRef('');
    const ultimaRutaRef = useRef('');

    useEffect(() => {
        let mounted = true;
        // En una recarga en vivo el modal solo se reabre si el contenido cambió: así un visitante
        // que ya lo cerró no lo vuelve a ver por un guardado ajeno.
        const esCambioDeRuta = ultimaRutaRef.current !== location.pathname;
        ultimaRutaRef.current = location.pathname;

        const fetchModalContent = async (): Promise<void> => {
            try {
                const [publicidad, tipos] = await Promise.all([
                    obtenerPublicidadModalActiva({ path: location.pathname }),
                    obtenerTiposPublicidad(),
                ]);
                if (!mounted) return;

                // Solo se abre con contenido de tipo modal: un carrusel, un banner
                // o una sección tienen su propio componente en la página.
                const render = tipos.find((tipo) => tipo.codigo === publicidad?.presentacion)?.visual?.render
                    || publicidad?.presentacion;
                const esModal = !publicidad?.presentacion || render === 'MODAL';

                if (!publicidad?.estado || !esModal) {
                    ultimaFirmaRef.current = '';
                    setModalContent(null);
                    setInternalOpen(false);
                    return;
                }

                const content = toModalContent(publicidad);
                if (!content.titlePlain || !content.bodyPlain) {
                    ultimaFirmaRef.current = '';
                    setModalContent(null);
                    setInternalOpen(false);
                    return;
                }

                const firma = JSON.stringify(content);
                const cambio = firma !== ultimaFirmaRef.current;
                ultimaFirmaRef.current = firma;
                setModalContent(content);
                if (esCambioDeRuta || cambio) setInternalOpen(true);
            } catch (error) {
                if (!mounted) return;
                console.error('No se pudo cargar el modal publicitario activo:', error);
                setModalContent(null);
                setInternalOpen(false);
            }
        };

        void fetchModalContent();

        return () => {
            mounted = false;
        };
    }, [location.pathname, versionContenido]);

    const handleClose = (): void => {
        if (onClose) {
            onClose();
        } else {
            setInternalOpen(false);
        }
    };

    // El destino se centraliza en Gobernanza → Redirects del módulo («Tienda»). El enlace del registro de
    // Publicidad queda solo como respaldo mientras no se haya parametrizado ese redirect.
    // «Activo» apagado en Redirects → el botón no se muestra.
    const destinoBoton = isGovernedPathDisabled('tienda') ? '' : (getGovernedTiendaPath() || modalContent?.buttonLink || '');

    const handleAcquire = (): void => {
        handleClose();
        if (!destinoBoton) return;

        if (/^https?:\/\//i.test(destinoBoton)) {
            window.location.assign(destinoBoton);
            return;
        }

        navigate(destinoBoton);
    };

    const handleOpenChange = (open: boolean): void => {
        if (!open) {
            handleClose();
        }
    };

    if (!modalContent) {
        return <></>;
    }

    return (
        <Dialog open={isOpen} onOpenChange={handleOpenChange}>
            <DialogContent className="w-[95%] max-h-[90vh] overflow-hidden border-none p-0 sm:w-[80%] md:max-w-[800px]">
                <div className="sr-only">
                    <DialogTitle>{modalContent.titlePlain}</DialogTitle>
                    <DialogDescription>{modalContent.bodyPlain}</DialogDescription>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2">
                    <div
                        className="h-[200px] w-full bg-muted bg-contain bg-center bg-no-repeat md:h-[400px]"
                        style={{
                            backgroundImage: fondoListo ? `url(${fondoListo})` : undefined,
                        }}
                    />

                    <div className="flex flex-col justify-center p-6 sm:p-8">
                        <h2
                            className="mb-3 text-3xl font-bold text-primary"
                            dangerouslySetInnerHTML={{ __html: sanitizeRichText(modalContent.titleHtml) }}
                        />

                        {modalContent.subtitle ? (
                            <p className="mb-3 text-lg font-semibold">
                                {modalContent.subtitle}
                            </p>
                        ) : null}

                        <div
                            className="mb-4 text-lg text-muted-foreground"
                            dangerouslySetInnerHTML={{ __html: sanitizeRichText(modalContent.bodyHtml) }}
                        />

                        {modalContent.price ? (
                            <p className="mb-6 text-2xl font-semibold text-primary">
                                {modalContent.price}
                            </p>
                        ) : null}

                        {modalContent.buttonText && destinoBoton ? (
                            <Button
                                onClick={handleAcquire}
                                className="w-full rounded-lg py-6 text-lg font-semibold"
                            >
                                {modalContent.buttonText}
                            </Button>
                        ) : null}
                    </div>
                </div>
            </DialogContent>
        </Dialog>
    );
}

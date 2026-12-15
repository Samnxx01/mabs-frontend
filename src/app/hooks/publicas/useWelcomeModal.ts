import { useImagenPrecargada } from "@/app/hooks/useImagenPrecargada";
import { useEffect, useRef, useState } from "react";
import { useContenidoPublicoEnVivo } from "@/app/realtime/contenidoPublicoRealtime";
import { useLocation, useNavigate } from "react-router-dom";
import { getGovernedTiendaPath, isGovernedPathDisabled } from "@/app/services/governedNavigation";
import { getPublicidadImageUrl, obtenerPublicidadModalActiva, obtenerTiposPublicidad, type PublicidadModal } from "@/app/services/contenidoDestacadoService";
import type { WelcomeModalProps } from "@/types/components";
import { sanitizeRichText, richTextToPlain } from "@/app/utils/sanitizeRichText";

/** Estado y efectos de WelcomeModal; conserva orden, consultas y mensajes de la vista original. */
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

/** Modelo consumido por la vista; no renderiza JSX ni cambia reglas del dominio. */
export function useWelcomeModal({ open: controlledOpen, onClose }: Partial<WelcomeModalProps> = {}) {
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


  return { modalContent, fondoListo, isOpen, destinoBoton, handleAcquire, handleOpenChange };
}

export { toModalContent };
export type { ModalContent };

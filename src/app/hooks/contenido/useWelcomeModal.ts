/**
 * Estado y efectos del modal publicitario de bienvenida.
 */
import { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useImagenPrecargada } from '@/app/hooks/useImagenPrecargada';
import { useContenidoPublicoEnVivo } from '@/app/realtime/contenidoPublicoRealtime';
import {
    esDestinoExterno,
    obtenerContenidoModalBienvenida,
    resolverDestinoBotonModal,
    type ContenidoModalBienvenida,
} from '@/app/services/welcomeModalService';

/**
 * @param controlledOpen Apertura controlada por el padre; si se omite, el hook la gestiona.
 * @param onClose Cierre delegado al padre.
 */
export function useWelcomeModal(controlledOpen?: boolean, onClose?: () => void) {
    const navigate = useNavigate();
    const location = useLocation();
    const [internalOpen, setInternalOpen] = useState<boolean>(false);
    const [modalContent, setModalContent] = useState<ContenidoModalBienvenida | null>(null);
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
                const content = await obtenerContenidoModalBienvenida(location.pathname);
                if (!mounted) return;

                if (!content) {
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

    const destinoBoton = resolverDestinoBotonModal(modalContent?.buttonLink);

    const handleAcquire = (): void => {
        handleClose();
        if (!destinoBoton) return;

        if (esDestinoExterno(destinoBoton)) {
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

    return { isOpen, modalContent, fondoListo, destinoBoton, handleAcquire, handleOpenChange };
}

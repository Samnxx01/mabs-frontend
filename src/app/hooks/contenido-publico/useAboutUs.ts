/** Modelo de AboutUs: estado, efectos y acciones extraidos sin alterar el flujo. */
import { useEffect, useRef, useState } from 'react';
import { useContenidoPublicoEnVivo } from '@/app/realtime/contenidoPublicoRealtime';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { obtenerPublicidadesActivas, obtenerTiposPublicidad, type PublicidadModal } from '@/app/services/contenidoDestacadoService';
import { mapPublicidadToAboutUs, tieneContenidoRenderizable, VISUAL_POR_DEFECTO, esCtaInscripcionMembresia, esCtaTienda } from '@/app/services/contenido-publico/contenidoPublicoVista';
import type { AboutUsContenido, BloqueContenido } from '@/app/types/contenido-publico/contenidoPublico';
import { toast } from 'react-toastify';
import { getGovernedTiendaPath, isGovernedPathDisabled } from '@/app/services/governedNavigation';
import { resolvePublicAttributionContext } from '@/app/services/publicAttributionParams';
import { resolverAccesoUnirmePipelineA } from '@/app/services/referralAttributionService';

export function useAboutUs({ previewPath }: { previewPath?: string } = {}) {
    const generandoEnlace = useRef(false);
    const navigate = useNavigate();
    const location = useLocation();
    // `previewPath` permite al admin previsualizar la ruta del home sin salir de su pantalla.
    const rutaConsulta = previewPath || location.pathname;
    // Se incrementa cuando el admin guarda cambios: dispara una nueva consulta silenciosa.
    const [versionContenido, setVersionContenido] = useState(0);
    useContenidoPublicoEnVivo('home-contenido', () => setVersionContenido((v) => v + 1));
    const [searchParams] = useSearchParams();
    /** Todos los contenidos de la ruta: cada registro se dibuja por separado. */
    const [bloques, setBloques] = useState<BloqueContenido[]>([]);

    useEffect(() => {
        let activo = true;

        const consultar = (comoVisitante: boolean) => obtenerPublicidadesActivas({
            path: rutaConsulta,
            seccionPath: rutaConsulta,
            comoVisitante,
        });

        const cargarContenido = async (): Promise<void> => {
            const tipos = await obtenerTiposPublicidad();

            // El carrusel, el banner y el encabezado tienen sus propios componentes en la página.
            const tieneOtroComponente = (codigo?: string): boolean => {
                const render = tipos.find((tipo) => tipo.codigo === codigo)?.visual?.render;
                return render === 'CARRUSEL' || render === 'BANNER' || render === 'ENCABEZADO'
                    || codigo === 'CARRUSEL' || codigo === 'BANNER' || codigo === 'ENCABEZADO';
            };

            const aBloques = (publicidades: PublicidadModal[]): BloqueContenido[] => publicidades
                .filter((item) => item.estado && !tieneOtroComponente(item.presentacion))
                .map((item, indice) => ({
                    id: String(item.iud || item._id || item.etiqueta || indice),
                    etiqueta: item.etiqueta,
                    contenido: mapPublicidadToAboutUs(item),
                    visual: {
                        ...VISUAL_POR_DEFECTO,
                        ...(tipos.find((tipo) => tipo.codigo === item.presentacion)?.visual || {}),
                    },
                }))
                .filter((bloque) => tieneContenidoRenderizable(bloque.contenido));

            let encontrados: BloqueContenido[] = [];

            // Con sesión, el contenido puede venir personalizado por tenant.
            try {
                encontrados = aBloques(await consultar(false));
            } catch (error) {
                console.error('No se pudo cargar el contenido de la sección con la sesión activa:', error);
            }

            // Es contenido público de la página: si la consulta con sesión falla o no
            // resuelve nada, se pide como visitante para que la sección no desaparezca.
            if (!encontrados.length) {
                try {
                    encontrados = aBloques(await consultar(true));
                } catch (error) {
                    console.error('No se pudo cargar el contenido público de la sección:', error);
                }
            }

            if (!activo) return;
            setBloques(encontrados);
        };

        void cargarContenido();

        return () => {
            activo = false;
        };
    }, [rutaConsulta, versionContenido]);

    // Sin registros activos no se muestra nada: no hay contenido de respaldo.


    

    /** Botones que llevan a la tienda («Conoce más nuestra tienda»): su destino se parametriza en Redirects → Tienda. */
    

    const irAlDestino = async (contenido: AboutUsContenido): Promise<void> => {
        if (!esCtaInscripcionMembresia(contenido)) {
            if (contenido.buttonAction !== 'NAVEGACION' && esCtaTienda(contenido)) {
                if (isGovernedPathDisabled('tienda')) {
                    toast.warning('El destino de la tienda está desactivado en la parametrización.');
                    return;
                }
                const destinoTienda = getGovernedTiendaPath();
                if (destinoTienda) {
                    navigate(destinoTienda);
                    return;
                }
            }
            const link = contenido.botonLink;
            if (!link) {
                toast.warning('Este botón todavía no tiene un destino configurado.');
                return;
            }
            if (/^https?:\/\//i.test(link)) {
                window.location.assign(link);
                return;
            }
            navigate(link);
            return;
        }
        if (generandoEnlace.current) return;
        generandoEnlace.current = true;
        const alertaId = toast.loading('Generando tu enlace de inscripción…');

        try {
            const query = searchParams.toString();
            const ctx = resolvePublicAttributionContext(query ? '?' + query : location.search);
            const acceso = await resolverAccesoUnirmePipelineA(ctx, contenido.publicidadId);

            if (!acceso.ok || !acceso.path) {
                toast.update(alertaId, {
                    render: acceso.mensaje || 'No fue posible generar tu enlace de inscripción. Intenta nuevamente.',
                    type: 'error',
                    isLoading: false,
                    autoClose: 7000,
                });
                return;
            }

            toast.update(alertaId, {
                render: acceso.origen === 'PADRE_DEFECTO'
                    ? 'Enlace generado con el patrocinador principal. Te llevamos a la inscripción.'
                    : 'Enlace de invitación validado. Te llevamos a la inscripción.',
                type: 'success',
                isLoading: false,
                autoClose: 3500,
            });
            navigate(acceso.path);
        } catch (error) {
            toast.update(alertaId, {
                render: error instanceof Error
                    ? error.message
                    : 'Ocurrió un error al generar el enlace de inscripción.',
                type: 'error',
                isLoading: false,
                autoClose: 7000,
            });
        } finally {
            generandoEnlace.current = false;
        }
    };
    
    return { bloques, irAlDestino };
}

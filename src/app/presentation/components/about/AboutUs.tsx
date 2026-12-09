import { Silueta } from '@/app/presentation/components/common/Precarga';
import { bannerEstabaVacio, recordarBannerVacio } from '@/app/utils/espacioBanner';
import React, { useEffect, useRef, useState } from "react";
import { useContenidoPublicoEnVivo } from "@/app/realtime/contenidoPublicoRealtime";
import { useLocation, useNavigate, useSearchParams } from "react-router-dom";
import {
    obtenerPublicidadesActivas,
    obtenerTiposPublicidad,
    type PublicidadModal,
    type TipoPublicidadVisual,
} from '@/app/services/contenidoDestacadoService';
import AboutUsView, {
    mapPublicidadToAboutUs,
    tieneContenidoRenderizable,
    type AboutUsContenido,
} from './AboutUsView';
import AboutUsWidget from './AboutUsWidget';
import AboutUsModal from './AboutUsModal';
import { toast } from 'react-toastify';
import { getGovernedTiendaPath, isGovernedPathDisabled } from '@/app/services/governedNavigation';
import { resolvePublicAttributionContext } from '@/app/services/publicAttributionParams';
import {
    isMembresiaReferidosPath,
    resolverAccesoUnirmePipelineA,
} from '@/app/services/referralAttributionService';

/** Visualización por defecto cuando el tipo aún no está parametrizado. */
const VISUAL_POR_DEFECTO: TipoPublicidadVisual = {
    render: 'SECCION',
    flotante: false,
    posicion: 'INFERIOR_DERECHA',
    ancho: '22rem',
    cerrable: true,
};

/** Un contenido de la ruta junto al modo en que debe dibujarse. */
interface BloqueContenido {
    id: string;
    contenido: AboutUsContenido;
    visual: TipoPublicidadVisual;
}

export default function AboutUs({ previewPath }: { previewPath?: string } = {}): React.ReactElement | null {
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
    const [rutaResuelta, setRutaResuelta] = useState<string | null>(null);

    useEffect(() => {
        let activo = true;

        const consultar = (comoVisitante: boolean) => obtenerPublicidadesActivas({
            path: rutaConsulta,
            seccionPath: rutaConsulta,
            comoVisitante,
        });

        const cargarContenido = async (): Promise<void> => {
            const tipos = await obtenerTiposPublicidad();

            // El carrusel y el banner tienen sus propios componentes en la página.
            const tieneOtroComponente = (codigo?: string): boolean => {
                const render = tipos.find((tipo) => tipo.codigo === codigo)?.visual?.render;
                return render === 'CARRUSEL' || render === 'BANNER'
                    || codigo === 'CARRUSEL' || codigo === 'BANNER';
            };

            const aBloques = (publicidades: PublicidadModal[]): BloqueContenido[] => publicidades
                .filter((item) => item.estado && !tieneOtroComponente(item.presentacion))
                .map((item, indice) => ({
                    id: String(item.iud || item._id || item.etiqueta || indice),
                    contenido: mapPublicidadToAboutUs(item),
                    visual: {
                        ...VISUAL_POR_DEFECTO,
                        ...(tipos.find((tipo) => tipo.codigo === item.presentacion)?.visual || {}),
                    },
                }))
                .filter((bloque) => tieneContenidoRenderizable(bloque.contenido));

            let encontrados: BloqueContenido[] = [];
            let fallo = false;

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
                    fallo = true;
                    console.error('No se pudo cargar el contenido público de la sección:', error);
                }
            }

            if (!activo) return;
            if (!fallo) recordarBannerVacio(`nosotros:${rutaConsulta}`, !encontrados.length);
            setBloques(encontrados);
            setRutaResuelta(rutaConsulta);
        };

        cargarContenido().catch((error) => {
            console.error('No se pudo preparar el contenido de la sección:', error);
            if (activo) setRutaResuelta(rutaConsulta);
        });

        return () => {
            activo = false;
        };
    }, [rutaConsulta, versionContenido]);

    // Sin registros activos no se muestra nada: no hay contenido de respaldo.
    if (!bloques.length) {
        if (rutaResuelta === rutaConsulta || bannerEstabaVacio(`nosotros:${rutaConsulta}`)) return null;
        return (
            <div className="bg-background py-12 md:py-24" aria-busy="true">
                <div className="container mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                    <Silueta className="h-[420px] w-full !rounded-xl" />
                </div>
            </div>
        );
    }

    const esCtaInscripcionMembresia = (contenido: AboutUsContenido): boolean => {
        if (contenido.buttonAction === 'REFERIDOS') return true;
        if (contenido.buttonAction === 'NAVEGACION') return false;
        const textoBoton = contenido.botonTexto
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
            .trim()
            .toLowerCase();

        return isMembresiaReferidosPath(contenido.botonLink)
            || textoBoton === 'visitanos';
    };

    /** Botones que llevan a la tienda («Conoce más nuestra tienda»): su destino se parametriza en Redirects → Tienda. */
    const esCtaTienda = (contenido: AboutUsContenido): boolean => {
        const textoBoton = contenido.botonTexto
            .normalize('NFD')
            .replace(/[̀-ͯ]/g, '')
            .trim()
            .toLowerCase();
        const rutaBoton = String(contenido.botonLink || '').split('?')[0].replace(/\/+$/, '').toLowerCase();
        return textoBoton.includes('tienda')
            || ['/public/render/productos', '/productos', '/tienda'].includes(rutaBoton);
    };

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
    return (
        <>
            {bloques.map(({ id, contenido, visual }) => {
                const onBotonClick = () => { void irAlDestino(contenido); };

                if (visual.render === 'MODAL') {
                    return <AboutUsModal key={id} contenido={contenido} onBotonClick={onBotonClick} />;
                }

                // La tarjeta puede ir flotando en una esquina o plasmada en la página.
                if (visual.render === 'TARJETA') {
                    return (
                        <AboutUsWidget
                            key={id}
                            contenido={contenido}
                            onBotonClick={onBotonClick}
                            visual={visual}
                        />
                    );
                }

                return (
                    <AboutUsView
                        key={id}
                        contenido={contenido}
                        onBotonClick={onBotonClick}
                    />
                );
            })}
        </>
    );
}

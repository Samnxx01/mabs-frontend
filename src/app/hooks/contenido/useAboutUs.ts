import { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { toast } from 'react-toastify';
import { useContenidoPublicoEnVivo } from '@/app/realtime/contenidoPublicoRealtime';
import { bannerEstabaVacio, recordarBannerVacio } from '@/app/utils/espacioBanner';
import { getGovernedTiendaPath, isGovernedPathDisabled } from '@/app/services/governedNavigation';
import { resolvePublicAttributionContext } from '@/app/services/publicAttributionParams';
import { resolverAccesoUnirmePipelineA } from '@/app/services/referralAttributionService';
import {
  consultarBloquesContenido,
  esCtaInscripcionMembresia,
  esCtaTienda,
  type AboutUsContenido,
  type BloqueContenido,
} from '@/app/services/aboutUsService';

/**
 * Contenidos de la ruta actual y destino de sus botones (tienda, enlace o inscripción con atribución).
 * @param previewPath Permite al admin previsualizar la ruta del home sin salir de su pantalla.
 * @returns Bloques, banderas para reservar u ocultar el espacio y la acción del botón.
 */
export function useAboutUs(previewPath?: string) {
  const generandoEnlace = useRef(false);
  const navigate = useNavigate();
  const location = useLocation();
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

    consultarBloquesContenido(rutaConsulta)
      .then(({ bloques: encontrados, fallo }) => {
        if (!activo) return;
        if (!fallo) recordarBannerVacio(`nosotros:${rutaConsulta}`, !encontrados.length);
        setBloques(encontrados);
        setRutaResuelta(rutaConsulta);
      })
      .catch((error) => {
        console.error('No se pudo preparar el contenido de la sección:', error);
        if (activo) setRutaResuelta(rutaConsulta);
      });

    return () => {
      activo = false;
    };
  }, [rutaConsulta, versionContenido]);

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

  const ocultar = !bloques.length
    && (rutaResuelta === rutaConsulta || bannerEstabaVacio(`nosotros:${rutaConsulta}`));

  return { bloques, ocultar, irAlDestino };
}

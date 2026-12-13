import { useEffect, useState } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { toast } from 'react-toastify';
import { useContenidoPublicoEnVivo } from '@/app/realtime/contenidoPublicoRealtime';
import { getNavigationSearch } from '@/app/router/navegacionPrivada';
import { bannerEstabaVacio, recordarBannerVacio } from '@/app/utils/espacioBanner';
import { resolvePublicAttributionContext } from '@/app/services/publicAttributionParams';
import { resolverAccesoUnirmePipelineA } from '@/app/services/referralAttributionService';
import {
  consultarBannerAfiliados,
  mismaRuta,
  rutaFinalAcceso,
  type BannerContenido,
  type BannerRespaldo,
} from '@/app/services/affiliateBannerService';
import { sanitizeRichText, richTextToPlain } from '@/app/utils/sanitizeRichText';
import type { AffiliateBannerProps } from '@/types/components';

/** Opciones del banner: textos puntuales, vista previa y respaldo. */
export type OpcionesAffiliateBanner = AffiliateBannerProps & {
  previewPath?: string;
  rutaRespaldo?: string;
  respaldo?: BannerRespaldo;
};

/**
 * Carga el banner de afiliados de la ruta y atiende su botón (acceso con token de Pipeline A).
 * @returns Textos e imagen resueltos, estado de carga y `ocultar`/`vacio` para decidir qué pintar.
 */
export function useAffiliateBanner({
  title,
  description,
  ctaText,
  onCtaClick,
  previewPath,
  rutaRespaldo,
  respaldo,
}: OpcionesAffiliateBanner) {
  const navigate = useNavigate();
  const location = useLocation();
  // `previewPath` permite al admin previsualizar la ruta del home sin salir de su pantalla.
  const rutaConsulta = previewPath || location.pathname;
  // Se incrementa cuando el admin guarda cambios: dispara una nueva consulta silenciosa.
  const [versionContenido, setVersionContenido] = useState(0);
  useContenidoPublicoEnVivo('home-contenido', () => setVersionContenido((v) => v + 1));
  const [searchParams] = useSearchParams();
  const [loading, setLoading] = useState(false);
  const [contenido, setContenido] = useState<BannerContenido | null>(null);
  // Se recuerda cuál falló: la imagen de un contenido posterior sí se muestra.
  const [imagenFallida, setImagenFallida] = useState('');
  const [rutaResuelta, setRutaResuelta] = useState<string | null>(null);

  // Todo el contenido proviene del registro de Publicidad de tipo BANNER
  // asociado a esta ruta: no hay textos ni imagen por defecto en el código.
  useEffect(() => {
    let activo = true;

    const cargar = async (): Promise<void> => {
      try {
        const banner = await consultarBannerAfiliados(rutaConsulta, rutaRespaldo);
        if (!activo) return;
        recordarBannerVacio(`afiliados:${rutaConsulta}`, !banner);
        setRutaResuelta(rutaConsulta);
        setContenido(banner);
      } catch (error) {
        if (!activo) return;
        console.error('No se pudo cargar el banner de afiliados:', error);
        setContenido(null);
        setRutaResuelta(rutaConsulta);
      }
    };

    void cargar();

    return () => {
      activo = false;
    };
  }, [rutaConsulta, rutaRespaldo, versionContenido]);

  const handleCtaClick = async (): Promise<void> => {
    if (onCtaClick) {
      onCtaClick();
      return;
    }

    const ctx = resolvePublicAttributionContext(
      searchParams.toString() ? `?${searchParams.toString()}` : getNavigationSearch(),
    );

    setLoading(true);
    const alertaEnCurso = toast.loading('Validando tu enlace de invitacion…');

    try {
      // El checkout siempre exige token de Pipeline A: se reutiliza el de la
      // invitación o se genera contra el patrocinador raíz. El destino base
      // sale de Gobernanza → Redirects del modulo.
      const acceso = await resolverAccesoUnirmePipelineA(ctx, contenido?.publicidadId);

      if (!acceso.ok || !acceso.path) {
        toast.update(alertaEnCurso, {
          render: 'No fue posible iniciar tu registro al programa. Intenta de nuevo en unos minutos.',
          type: 'error',
          isLoading: false,
          autoClose: 6000,
        });
        return;
      }

      // La ruta puede parametrizarse desde el panel, pero el token generado
      // manda: si el destino configurado no coincide con el que habilita el
      // token, se navega al resuelto para no romper la atribución.
      const destinoParametrizado = contenido?.ctaLink || '';
      if (destinoParametrizado && !mismaRuta(destinoParametrizado, acceso.path)) {
        console.warn(
          `[AffiliateBanner] El destino parametrizado (${destinoParametrizado}) no coincide con la ruta que habilita el token (${acceso.path}). Se usa la ruta con token.`,
        );
      }

      // Se conserva el query del acceso (token de Pipeline A) sobre la ruta final.
      const destino = rutaFinalAcceso(acceso.path, destinoParametrizado);

      toast.update(alertaEnCurso, {
        render: 'Enlace validado. Te llevamos al registro del programa.',
        type: 'success',
        isLoading: false,
        autoClose: 3000,
      });

      navigate(destino);
    } catch (error: unknown) {
      // Falla de red o del servicio de atribución: la transacción no se completó.
      console.error('[AffiliateBanner] Error al resolver el acceso al programa:', error);
      toast.update(alertaEnCurso, {
        render: (error as { message?: string } | null | undefined)?.message
          || 'Ocurrio un error al procesar tu registro. Intenta de nuevo.',
        type: 'error',
        isLoading: false,
        autoClose: 6000,
      });
    } finally {
      setLoading(false);
    }
  };

  // Las props siguen permitiendo un override puntual desde quien lo monte.
  // El respaldo entra solo con la consulta ya resuelta, para no mostrarlo y reemplazarlo enseguida.
  const porDefecto = !contenido && rutaResuelta === rutaConsulta ? respaldo : undefined;
  const titulo = porDefecto?.titulo || title;
  const descripcion = porDefecto?.descripcion || description;
  const tituloHtml = contenido?.tituloHtml || (titulo ? sanitizeRichText(titulo) : '');
  const descripcionHtml = contenido?.descripcionHtml || (descripcion ? sanitizeRichText(descripcion) : '');
  const textoBoton = contenido?.ctaText || porDefecto?.ctaText || ctaText || '';
  const imagen = contenido?.imagen || porDefecto?.imagen || '';
  const badge = contenido?.badge || porDefecto?.badge || '';

  // Sin contenido administrado el banner no se muestra: nada queda quemado.
  const vacio = !richTextToPlain(tituloHtml) && !richTextToPlain(descripcionHtml);
  const ocultar = vacio && (rutaResuelta === rutaConsulta
    || (!respaldo && bannerEstabaVacio(`afiliados:${rutaConsulta}`)));

  return {
    loading,
    tituloHtml,
    descripcionHtml,
    textoBoton,
    imagen,
    badge,
    vacio,
    ocultar,
    hayImagen: Boolean(imagen) && imagenFallida !== imagen,
    marcarImagenFallida: () => setImagenFallida(imagen),
    handleCtaClick,
  };
}

import React, { useState, useEffect, useCallback } from 'react';
import { useContenidoPublicoEnVivo } from '@/app/realtime/contenidoPublicoRealtime';
import { completarRedes, obtenerRedesSocialesPublico, REDES_SOCIALES, type RedesSociales } from '@/app/services/redesSocialesService';
import { fetchPerfilCorporativoPublico, PERFIL_CORPORATIVO_UPDATED_EVENT } from '@/app/services/perfilCorporativoPublicoService';
import { useAuth } from '@/app/providers/AuthProvider';
import { getNavbarNavigationRoutes } from '@/app/services/routeService';
import { type FooterProps } from '@/types/components';
import { postPublicidadSuscribir, getListarUserCoporativoPerfilPublico } from '@/app/services/comun/footerService';
import { PerfilData } from './footerTipos';

/**
 * Estado, efectos y acciones de Footer. Las llamadas HTTP van por los servicios;
 * el componente solo pinta con lo que devuelve este hook.
 */
export function useFooter(props: FooterProps) {
  const { variant = 'default' } = props;

  const isMinimal = variant === 'minimal';

  const { user, token } = useAuth();


  const [newsletterEmail, setNewsletterEmail] = useState('');

  const [newsletterBusy, setNewsletterBusy] = useState(false);

  const [newsletterMessage, setNewsletterMessage] = useState('');

  const suscribirNewsletter = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (newsletterBusy) return;
    setNewsletterBusy(true); setNewsletterMessage('');
    try {
      const result = await postPublicidadSuscribir(newsletterEmail);
      setNewsletterMessage(result.msg || 'Suscripción guardada.'); setNewsletterEmail('');
    } catch (error) { setNewsletterMessage(error instanceof Error ? error.message : 'No se pudo guardar la suscripción.'); }
    finally { setNewsletterBusy(false); }
  };

  const [loading, setLoading] = useState(true);

  const [perfil, setPerfil] = useState<PerfilData | null>(null);

  const [redes, setRedes] = useState<RedesSociales>(() => completarRedes());

  const [quickLinks, setQuickLinks] = useState<Array<{ path: string; label: string }>>([]);


  // Carga perfil publico al montar: no envia JWT
  useEffect(() => {
    let active = true;

    const fetchPublicPerfil = async () => {
      try {
        const [perfilRes, dynamicLinks] = await Promise.all([
          fetchPerfilCorporativoPublico(),
          getNavbarNavigationRoutes(false)
        ]);

        if (!active) return;

        if (Array.isArray(dynamicLinks) && dynamicLinks.length > 0) {
          setQuickLinks(dynamicLinks.map((item) => ({
            path: item.path,
            label: item.label
          })));
        }

        if (perfilRes?.ok && perfilRes?.perfil) {
          setPerfil(perfilRes.perfil);
        }
      } catch (err) {
        console.error('Error al cargar perfil publico del footer:', err);
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    fetchPublicPerfil();

    return () => {
      active = false;
    };
  }, []);


  // Si hay sesion/token, intenta perfil privado sin forzar logout en 401
  useEffect(() => {
    if (!user || !token) return;

    let active = true;

    const fetchPrivatePerfil = async () => {
      try {
        const [perfilRes, dynamicLinks] = await Promise.all([
          getListarUserCoporativoPerfilPublico(),
          getNavbarNavigationRoutes(true)
        ]);

        if (!active) return;

        if (Array.isArray(dynamicLinks) && dynamicLinks.length > 0) {
          setQuickLinks(dynamicLinks.map((item) => ({
            path: item.path,
            label: item.label
          })));
        }

        if (perfilRes?.ok && perfilRes?.perfil) {
          setPerfil(perfilRes.perfil);
        }
      } catch (err) {
        console.error('Error al cargar perfil privado del footer, se mantiene publico:', err);
      }
    };

    fetchPrivatePerfil();

    return () => {
      active = false;
    };
  }, [user, token]);


  const cargarRedes = useCallback(() => {
    obtenerRedesSocialesPublico()
      .then((res) => setRedes(completarRedes(res?.redes)))
      .catch(() => { /* se conservan las redes que ya se muestran */ });
  }, []);


  useEffect(() => { cargarRedes(); }, [cargarRedes]);


  // El admin guardó cambios: el footer se actualiza en silencio, sin recargar.
  useContenidoPublicoEnVivo('redes-sociales', cargarRedes);


  // El perfil corporativo cambió: el servicio ya descartó su caché, aquí solo se vuelve a leer.
  const recargarPerfilPublico = useCallback(() => {
    if (user && token) return; // con sesión manda el perfil privado
    fetchPerfilCorporativoPublico()
      .then((res) => { if (res?.ok && res?.perfil) setPerfil(res.perfil); })
      .catch(() => { /* se conserva el perfil que ya se muestra */ });
  }, [user, token]);

  useEffect(() => {
    window.addEventListener(PERFIL_CORPORATIVO_UPDATED_EVENT, recargarPerfilPublico);
    return () => window.removeEventListener(PERFIL_CORPORATIVO_UPDATED_EVENT, recargarPerfilPublico);
  }, [recargarPerfilPublico]);


  const redesVisibles = REDES_SOCIALES.filter((red) => redes[red]);


  // Los enlaces salen del catálogo de rutas del backend; sin catálogo no se inventan enlaces.
  const linksToRender = quickLinks;


  const razonSocial = perfil?.razon_social;
  const textoDerechosAutor = perfil?.textoDerechosAutor?.trim() || razonSocial;

  const descripcion =
    perfil?.descripcion;

  const correo =
    perfil?.direccion_empresa_relacion?.correo_empresa ||
    perfil?.regisUsuario?.correo 

  const telefono =
    perfil?.direccion_empresa_relacion?.telefono_empresa ||
    perfil?.movil_corporativo?.toString() ||
    '';

  const prefijo = perfil?.direccion_empresa_relacion?.prefijo?.prefijoTelefonicoPais;

  const horario = perfil?.direccion_empresa_relacion?.horario_atencion;

  return {
    isMinimal,
    suscribirNewsletter,
    redesVisibles,
    linksToRender,
    razonSocial,
    textoDerechosAutor,
    correo,
    telefono,
    prefijo,
    horario,
    newsletterEmail,
    setNewsletterEmail,
    newsletterBusy,
    newsletterMessage,
    loading,
    redes,
  };
}

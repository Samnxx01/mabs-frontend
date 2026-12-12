/**
 * @module
 * Favicon, metadatos y datos estructurados de la empresa; se recalculan al navegar dentro de la SPA y cuando
 * cambian el logo o el perfil. Movido tal cual desde CorporateFavicon.
 */
import { useEffect } from 'react';
import { useAuth } from '@/app/providers/AuthProvider';
import { useVersionContenidoPublico } from '@/app/hooks/branding/useVersionContenidoPublico';
import { fetchSplashLogo, resolveSplashLogoUrl } from '@/app/services/splashLogoService';
import {
  fetchPerfilCorporativoPublico,
  PERFIL_CORPORATIVO_UPDATED_EVENT,
} from '@/app/services/perfilCorporativoPublicoService';
import { getAuthToken } from '@/app/services/sesionService';
import { getSeoConfiguracionPublico } from '@/app/services/comun/corporateFaviconService';

export const CORPORATE_LOGO_UPDATED_EVENT = 'mabs-corporate-logo-updated';

const applyFavicon = (url: string | null, mimetype?: string): void => {
  // Un fallo temporal no reemplaza el último icono parametrizado.
  if (!url) return;
  let link = document.querySelector<HTMLLinkElement>('link[rel="icon"]');
  if (!link) {
    link = document.createElement('link');
    link.rel = 'icon';
    document.head.appendChild(link);
  }

  // La API puede fallar o no devolver logo: se conserva el icono estatico publicado.
  const type = url ? (url.match(/^data:(image\/[^;,]+)/i)?.[1] || mimetype) : 'image/png';
  if (type) link.type = type;
  else link.removeAttribute('type');
  link.href = url;
  const appleIcon = document.querySelector<HTMLLinkElement>('link[rel="apple-touch-icon"]');
  if (appleIcon) appleIcon.href = url;
};

const setMetaContent = (selector: string, content: string): void => {
  document.querySelector<HTMLMetaElement>(selector)?.setAttribute('content', content);
};

/** Campos del perfil corporativo público que usan los metadatos (el resto del perfil no interviene). */
interface PerfilMetadatos {
  razon_social?: unknown;
  descripcion?: unknown;
  movil_corporativo?: unknown;
}

/** Campos de la configuración SEO pública que usan los metadatos. */
interface SeoMetadatos {
  title?: unknown;
  description?: unknown;
  siteUrl?: unknown;
  noindexPaths?: unknown;
  indexable?: unknown;
  googleVerification?: unknown;
  bingVerification?: unknown;
}

const applyCorporateMetadata = (perfil: PerfilMetadatos | null | undefined, logoUrl: string | null, seo: SeoMetadatos | null | undefined): void => {
  const name = String(perfil?.razon_social || '').trim();
  // Título y descripción SEO del Dashboard (SEO y buscadores); si están vacíos, se usa el perfil corporativo.
  const title = String(seo?.title || '').trim() || name;
  const description = String(seo?.description || '').trim() || String(perfil?.descripcion || '').trim();
  if (title) document.title = title;
  setMetaContent('meta[name="application-name"]', name);
  setMetaContent('meta[name="description"]', description);
  setMetaContent('meta[property="og:site_name"]', name);
  setMetaContent('meta[property="og:title"]', title);
  setMetaContent('meta[property="og:description"]', description);
  setMetaContent('meta[property="og:image"]', logoUrl || '');
  setMetaContent('meta[name="twitter:title"]', title);
  setMetaContent('meta[name="twitter:description"]', description);
  setMetaContent('meta[name="twitter:image"]', logoUrl || '');

  // Parametrizado desde el backend (/api/seo/configuracion/publico): dominio, rutas sin indexar y códigos de verificación.
  const siteUrl = String(seo?.siteUrl || window.location.origin).replace(/\/+$/, '');
  const canonicalUrl = `${siteUrl}${window.location.pathname === '/' ? '' : window.location.pathname}`;
  const noindexPaths: string[] = Array.isArray(seo?.noindexPaths) ? seo.noindexPaths.map(String) : [];
  const privada = seo?.indexable === false || noindexPaths.some((p) => window.location.pathname.startsWith(p));
  setMetaContent('meta[name="robots"]', privada ? 'noindex, nofollow' : 'index, follow');
  setMetaContent('meta[name="google-site-verification"]', String(seo?.googleVerification || ''));
  setMetaContent('meta[name="msvalidate.01"]', String(seo?.bingVerification || ''));
  setMetaContent('meta[property="og:url"]', canonicalUrl);

  let canonical = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!canonical) {
    canonical = document.createElement('link');
    canonical.rel = 'canonical';
    document.head.appendChild(canonical);
  }
  canonical.href = canonicalUrl;

  let structuredData = document.querySelector<HTMLScriptElement>('#corporate-structured-data');
  if (!structuredData) {
    structuredData = document.createElement('script');
    structuredData.id = 'corporate-structured-data';
    structuredData.type = 'application/ld+json';
    document.head.appendChild(structuredData);
  }
  structuredData.textContent = JSON.stringify({
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name,
    url: siteUrl,
    ...(description ? { description } : {}),
    ...(perfil?.movil_corporativo ? { telephone: String(perfil.movil_corporativo) } : {}),
    ...(logoUrl ? { logo: logoUrl } : {}),
  });
};

/** Aplica la identidad corporativa a la pestaña mientras el componente que lo usa está montado. */
export function useCorporateFavicon(): void {
  const { user } = useAuth();
  // Cambios de SEO hechos por el admin: se vuelve a aplicar título, metadatos y datos estructurados.
  const versionSeo = useVersionContenidoPublico('seo');

  useEffect(() => {
    let active = true;
    let revision = 0;

    const refreshFavicon = async (): Promise<void> => {
      const actual = ++revision;
      const useAuth = Boolean(getAuthToken());
      const [logoResult, perfilResult, seoResult] = await Promise.allSettled([
        fetchSplashLogo(useAuth),
        fetchPerfilCorporativoPublico(),
        getSeoConfiguracionPublico(),
      ]);
      if (!active || actual !== revision) return;
      const logoResponse = logoResult.status === 'fulfilled' ? logoResult.value : null;
      const seoResponse = seoResult.status === 'fulfilled' ? seoResult.value : null;
      const perfilResponse = perfilResult.status === 'fulfilled' ? perfilResult.value : null;
      const logoUrl = resolveSplashLogoUrl(logoResponse?.logo);
      applyFavicon(logoUrl, logoResponse?.logo?.mimetype);
      applyCorporateMetadata(perfilResponse?.perfil, logoUrl, seoResponse?.seo);
    };

    void refreshFavicon();

    // Navegación interna de la SPA (pushState/replaceState/atrás): recalcula canonical y robots de la ruta nueva.
    // Si solo cambian la consulta o el hash (p. ej. al teclear en un buscador) no hay nada que recalcular.
    let rutaAplicada = window.location.pathname;
    const onRouteChange = (): void => {
      if (window.location.pathname === rutaAplicada) return;
      rutaAplicada = window.location.pathname;
      void refreshFavicon();
    };
    const originalPush = window.history.pushState;
    const originalReplace = window.history.replaceState;
    window.history.pushState = function (...args) { const r = originalPush.apply(this, args); onRouteChange(); return r; };
    window.history.replaceState = function (...args) { const r = originalReplace.apply(this, args); onRouteChange(); return r; };
    window.addEventListener('popstate', onRouteChange);

    window.addEventListener(CORPORATE_LOGO_UPDATED_EVENT, refreshFavicon);
    window.addEventListener(PERFIL_CORPORATIVO_UPDATED_EVENT, refreshFavicon);

    return () => {
      active = false;
      window.history.pushState = originalPush;
      window.history.replaceState = originalReplace;
      window.removeEventListener('popstate', onRouteChange);
      window.removeEventListener(CORPORATE_LOGO_UPDATED_EVENT, refreshFavicon);
      window.removeEventListener(PERFIL_CORPORATIVO_UPDATED_EVENT, refreshFavicon);
    };
  }, [user, versionSeo]);
}

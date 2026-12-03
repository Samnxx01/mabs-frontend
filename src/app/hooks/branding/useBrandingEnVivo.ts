/** Efectos de marca y paleta que estaban dentro de BrandingProvider (§ Componentes sin lógica). */
import { useEffect, type MutableRefObject } from 'react';
import { obtenerBrandingPublico, type BrandingConfig } from '@/app/services/brandingWidget';
import { aplicarPaletaEnApp, restaurarPaletaLocal, type ColoresPaleta } from '@/app/utils/ColorUtils';
import { fusionarColoresApp, type ColoresApp } from '@/app/services/coloresAppService';
import { getSocket } from '@/app/socket/socketService';
import { applyBranding, cargarYAplicarPaletaActiva } from '@/app/services/branding/aplicacionBranding';
import { applyRouteOverrides } from '@/app/services/branding/overridesRuta';

/** Aplica la paleta que llega por socket. */
export function usePaletaPorSocket(): void {
  // Socket puede conectarse tras el login — enganchamos el evento de paleta en toda la app.
  useEffect(() => {
    const handler = (data: { colores?: Partial<ColoresPaleta> }): void => {
      if (!data?.colores) return;
      aplicarPaletaEnApp(fusionarColoresApp(data.colores as Partial<ColoresApp>) as ColoresPaleta);
    };

    let detach: (() => void) | undefined;
    const tick = (): void => {
      const s = getSocket();
      if (s && !detach) {
        s.on('paleta-colores-actualizada', handler);
        detach = () => {
          s.off('paleta-colores-actualizada', handler);
          detach = undefined;
        };
      }
    };

    tick();
    const id = window.setInterval(tick, 1000);
    return () => {
      window.clearInterval(id);
      detach?.();
    };
  }, []);
}

/**
 * Carga el branding público de la ruta actual y la paleta activa; se repite al cambiar de ruta o de sesión,
 * y recarga la paleta cuando cambia la clase del documento (tema claro/oscuro).
 */
export function useBrandingPorRuta(
  pathname: string,
  token: string | null,
  appliedVarsRef: MutableRefObject<Set<string>>,
): void {
  useEffect(() => {
    let brandingSnapshot: BrandingConfig | null = null;

    const observer = new MutationObserver(() => {
      if (brandingSnapshot) {
        // Misma paleta para claro/oscuro y rutas públicas/privadas: solo colores-app (GET /publica).
        void cargarYAplicarPaletaActiva();
      }
    });

    const cargarBranding = async (): Promise<void> => {
      // Antes de cualquier await: misma paleta que ya tenía el usuario (post-login / LoadingScreen).
      restaurarPaletaLocal();

      try {
        const branding = await obtenerBrandingPublico();
        if (branding) {
          const effectiveBranding = applyRouteOverrides(branding, pathname);
          brandingSnapshot = effectiveBranding;
          applyBranding(effectiveBranding, appliedVarsRef.current);
          // No aplicar branding.paleta.light/dark aquí: choca con --primary/--background de colores-app.
        } else {
          brandingSnapshot = null;
        }
      } catch (error) {
        brandingSnapshot = null;
        console.warn('No se pudo aplicar branding dinamico:', error);
      }

      // Tras tipografía del widget: restaurar cache local hasta confirmar servidor.
      restaurarPaletaLocal();

      // Servidor (colores-app) es fuente de verdad.
      await cargarYAplicarPaletaActiva();
    };

    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class'],
    });

    cargarBranding();

    return () => {
      observer.disconnect();
      appliedVarsRef.current.forEach((cssVar) => document.documentElement.style.removeProperty(cssVar));
      appliedVarsRef.current.clear();
    };
  }, [pathname, token]);
}

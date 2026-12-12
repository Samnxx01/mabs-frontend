/** Efectos de marca y paleta que estaban dentro de BrandingProvider (§ Componentes sin lógica). */
import { useEffect, useRef, type MutableRefObject } from 'react';
import { useContenidoPublicoEnVivo } from '@/app/realtime/contenidoPublicoRealtime';
import { obtenerBrandingPublico, type BrandingConfig } from '@/app/services/brandingWidget';
import { aplicarPaletaEnApp, restaurarPaletaLocal, type ColoresPaleta } from '@/app/utils/ColorUtils';
import { fusionarColoresApp, type ColoresApp } from '@/app/services/coloresAppService';
import type { Socket } from 'socket.io-client';
import { getSocket, SOCKET_INSTANCE_CREATED_EVENT } from '@/app/socket/socketService';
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

    let observado: Socket | null = null;
    const observar = (candidato: Socket | null): void => {
      if (observado === candidato) return;
      observado?.off('paleta-colores-actualizada', handler);
      observado = candidato;
      candidato?.on('paleta-colores-actualizada', handler);
    };
    // Al cerrar e iniciar sesión se crea otra instancia: hay que pasar la escucha a la nueva.
    const alCrearSocket = (event: Event): void => observar((event as CustomEvent<Socket>).detail);

    const revisar = (): void => observar(getSocket());

    revisar();
    window.addEventListener(SOCKET_INSTANCE_CREATED_EVENT, alCrearSocket);
    // Respaldo: cubre un socket que aparezca o desaparezca sin aviso. Solo compara la referencia.
    const intervalo = window.setInterval(revisar, 1000);
    return () => {
      window.clearInterval(intervalo);
      window.removeEventListener(SOCKET_INSTANCE_CREATED_EVENT, alCrearSocket);
      observado?.off('paleta-colores-actualizada', handler);
    };
  }, []);
}

/**
 * Carga el branding público de la ruta actual y la paleta activa; se repite al cambiar de ruta o de sesión,
 * y recarga la paleta cuando cambia la clase del documento (tema claro/oscuro).
 * También vuelve a aplicarlo cuando el admin guarda el branding, sin retirar antes las variables ya aplicadas.
 */
export function useBrandingPorRuta(
  pathname: string,
  token: string | null,
  appliedVarsRef: MutableRefObject<Set<string>>,
): void {
  /** Carga de la ruta vigente, para repetirla en vivo sin volver a montar el efecto. */
  const recargarRef = useRef<(() => Promise<void>) | null>(null);
  useContenidoPublicoEnVivo('branding-widget', () => { void recargarRef.current?.(); });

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

    recargarRef.current = cargarBranding;
    cargarBranding();

    const variablesAplicadas = appliedVarsRef; // Set de variables CSS aplicadas, no un nodo del DOM.
    return () => {
      recargarRef.current = null;
      observer.disconnect();
      variablesAplicadas.current.forEach((cssVar) => document.documentElement.style.removeProperty(cssVar));
      variablesAplicadas.current.clear();
    };
  }, [pathname, token, appliedVarsRef]);
}

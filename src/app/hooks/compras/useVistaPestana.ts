/**
 * Resuelve la vista de una pestaña y sincroniza sus APIs antes de montar su contenido (mismo patrón que EditarRutaModal).
 * Un fallo al sincronizar no bloquea la pestaña: el backend sigue siendo quien autoriza.
 */
import { useEffect, useState } from 'react';
import { useAjustarAlCambiar } from '@/app/hooks/useAjustarAlCambiar';
import { getAuthorizedRoutes } from '@/app/services/routeService';
import { prepararAccionRuta } from '@/app/services/prepararAccionRutaService';
import { vistaDePestana, type RutaConComponente } from '@/app/services/compras/vistasConfigDevolucion';

export interface VistaPestana {
  listo: boolean;
  vista?: string;
  componente: string;
  propia: boolean;
  aviso: string | null;
}

export function useVistaPestana(componente: string, respaldo?: string): VistaPestana {
  const [estado, setEstado] = useState<VistaPestana>({ listo: false, componente, propia: false, aviso: null });

  // Al cambiar de pestaña/respaldo se reinicia el estado durante el render (en el montaje ya está en su valor inicial).
  useAjustarAlCambiar([componente, respaldo], () => setEstado({ listo: false, componente, propia: false, aviso: null }));

  useEffect(() => {
    let activo = true;
    const resolver = async (): Promise<void> => {
      const autorizadas = await getAuthorizedRoutes();
      const rutas = [
        ...(autorizadas.adminRoutes ?? []), ...(autorizadas.publicRoutes ?? []), ...(autorizadas.authRoutes ?? []),
        ...(autorizadas.privateStandaloneRoutes ?? []), ...(autorizadas.hybridAdminShellRoutes ?? []), ...(autorizadas.hybridStorefrontRoutes ?? []),
      ] as RutaConComponente[];
      const r = vistaDePestana(rutas, componente, respaldo);
      let aviso: string | null = null;
      if (r.vista) {
        try {
          await prepararAccionRuta(r.vista, r.componente);
        } catch (e) {
          aviso = e instanceof Error ? e.message : 'No se pudieron sincronizar las APIs.';
        }
      }
      if (activo) setEstado({ listo: true, vista: r.vista, componente: r.componente, propia: r.propia, aviso });
    };
    void resolver().catch((e) => {
      if (activo) setEstado({ listo: true, componente, propia: false, aviso: e instanceof Error ? e.message : 'No se pudieron leer las rutas.' });
    });
    return () => { activo = false; };
  }, [componente, respaldo]);

  return estado;
}

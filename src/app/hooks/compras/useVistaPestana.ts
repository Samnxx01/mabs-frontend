/**
 * Resuelve la vista de una pestaña y sincroniza sus APIs antes de montar su contenido (mismo patrón que EditarRutaModal).
 * Un fallo al sincronizar no bloquea la pestaña: el backend sigue siendo quien autoriza.
 */
import { useEffect, useState } from 'react';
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

/** Todas las rutas autorizadas de la sesión, con el path tal como está guardado. */
export async function leerRutasAutorizadas(): Promise<RutaConComponente[]> {
  const autorizadas = await getAuthorizedRoutes();
  return [
    ...(autorizadas.adminRoutes ?? []), ...(autorizadas.publicRoutes ?? []), ...(autorizadas.authRoutes ?? []),
    ...(autorizadas.privateStandaloneRoutes ?? []), ...(autorizadas.hybridAdminShellRoutes ?? []), ...(autorizadas.hybridStorefrontRoutes ?? []),
  ] as RutaConComponente[];
}

export function useVistaPestana(componente: string, respaldo?: string): VistaPestana {
  const [estado, setEstado] = useState<VistaPestana>({ listo: false, componente, propia: false, aviso: null });

  useEffect(() => {
    let activo = true;
    setEstado({ listo: false, componente, propia: false, aviso: null });
    const resolver = async (): Promise<void> => {
      const rutas = await leerRutasAutorizadas();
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

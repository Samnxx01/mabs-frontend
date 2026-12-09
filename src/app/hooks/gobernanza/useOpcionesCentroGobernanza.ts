import { useEffect, useRef, useState } from 'react';
import { toast } from 'react-toastify';
import { obtenerOpcionesRolesBotones } from '@/app/services/gobernanzaBotonesService';
import { fetchGobernanzaModuloFiltrosOpciones } from '@/app/services/gobernanza/support/gobernanzaModuloService';
import type { GobernanzaFiltroTenantSuperAdminOpcion } from '@/app/types/gobernanza/support/gobernanzaModuloApiTypes';

/** Reutiliza opciones solo tras una carga completa; cerrar invalida las respuestas de esa apertura. */
export function useOpcionesCentroGobernanza({ habilitado }: { habilitado: boolean }) {
  const [roleOptions, setRoleOptions] = useState<Awaited<ReturnType<typeof obtenerOpcionesRolesBotones>>>({ roles: [], rolesGlobales: [] });
  const [tenantSuperAdmins, setTenantSuperAdmins] = useState<GobernanzaFiltroTenantSuperAdminOpcion[]>([]);
  const [loading, setLoading] = useState(false);
  const cargadas = useRef(false);
  useEffect(() => {
    if (!habilitado) { setLoading(false); return; }
    if (cargadas.current) return;
    let vigente = true;
    setLoading(true);
    void Promise.allSettled([obtenerOpcionesRolesBotones(), fetchGobernanzaModuloFiltrosOpciones()])
      .then(([roles, filtros]) => {
        if (!vigente) return;
        if (roles.status === 'fulfilled') setRoleOptions(roles.value);
        else setRoleOptions({ roles: [], rolesGlobales: [] });
        if (filtros.status === 'fulfilled') setTenantSuperAdmins(filtros.value?.tenantSuperAdmins ?? []);
        else toast.error(filtros.reason instanceof Error ? filtros.reason.message : 'No se pudieron cargar los tenants');
        // Un fallo parcial debe permitir reintentar al volver a la pestaña.
        cargadas.current = roles.status === 'fulfilled' && filtros.status === 'fulfilled';
        setLoading(false);
      });
    return () => { vigente = false; };
  }, [habilitado]);
  return { roleOptions, tenantSuperAdmins, loading };
}

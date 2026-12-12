import { useEffect, useState } from 'react';
import { toast } from 'react-toastify';
import { obtenerOpcionesRolesBotones } from '@/app/services/gobernanzaBotonesService';
import { fetchGobernanzaModuloFiltrosOpciones } from '@/app/services/gobernanza/support/gobernanzaModuloService';
import type { GobernanzaFiltroTenantSuperAdminOpcion } from '@/app/types/gobernanza/support/gobernanzaModuloApiTypes';

/** Reutiliza opciones solo tras una carga completa; cerrar invalida las respuestas de esa apertura. */
export function useOpcionesCentroGobernanza({ habilitado }: { habilitado: boolean }) {
  const [roleOptions, setRoleOptions] = useState<Awaited<ReturnType<typeof obtenerOpcionesRolesBotones>>>({ roles: [], rolesGlobales: [] });
  const [tenantSuperAdmins, setTenantSuperAdmins] = useState<GobernanzaFiltroTenantSuperAdminOpcion[]>([]);
  // Nace en true si ya está habilitado: el efecto de abajo arranca la carga en ese caso.
  const [loading, setLoading] = useState(habilitado);
  /** true solo tras una carga completa (roles y filtros); un fallo parcial lo deja en false para reintentar. */
  const [cargadas, setCargadas] = useState(false);
  // Ajuste durante el render (en lugar de un setState síncrono en el efecto): al cambiar `habilitado` el indicador
  // se apaga al cerrar y se enciende al abrir solo si todavía hay que cargar. El fin de la carga lo apaga el `.then`.
  const [habilitadoPrevio, setHabilitadoPrevio] = useState(habilitado);
  if (habilitadoPrevio !== habilitado) {
    setHabilitadoPrevio(habilitado);
    setLoading(habilitado && !cargadas);
  }
  useEffect(() => {
    if (!habilitado || cargadas) return;
    let vigente = true;
    void Promise.allSettled([obtenerOpcionesRolesBotones(), fetchGobernanzaModuloFiltrosOpciones()])
      .then(([roles, filtros]) => {
        if (!vigente) return;
        if (roles.status === 'fulfilled') setRoleOptions(roles.value);
        else setRoleOptions({ roles: [], rolesGlobales: [] });
        if (filtros.status === 'fulfilled') setTenantSuperAdmins(filtros.value?.tenantSuperAdmins ?? []);
        else toast.error(filtros.reason instanceof Error ? filtros.reason.message : 'No se pudieron cargar los tenants');
        // Un fallo parcial debe permitir reintentar al volver a la pestaña.
        setCargadas(roles.status === 'fulfilled' && filtros.status === 'fulfilled');
        setLoading(false);
      });
    return () => { vigente = false; };
  }, [habilitado, cargadas]);
  return { roleOptions, tenantSuperAdmins, loading };
}

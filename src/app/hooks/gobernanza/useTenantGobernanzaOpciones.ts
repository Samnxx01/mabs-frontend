import { useEffect, useState } from 'react';
import { toast } from 'react-toastify';
import { obtenerOpcionesRolesBotones, type OpcionesRolesBotones } from '@/app/services/gobernanzaBotonesService';
import { fetchGobernanzaModuloFiltrosOpciones } from '@/app/services/gobernanza/support/gobernanzaModuloService';
import type { GobernanzaFiltroTenantGlobalOpcion, GobernanzaFiltroTenantSuperAdminOpcion, GobernanzaFiltroUsuarioOpcion } from '@/app/types/gobernanza/support/gobernanzaModuloApiTypes';

/** Coordina exclusivamente la carga y el ciclo de vida de las opciones de alcance. */
export function useTenantGobernanzaOpciones(activo: boolean, tenantSuperAdminIds: string[]) {
  const [roleOptions, setRoleOptions] = useState<OpcionesRolesBotones>({ roles: [], rolesGlobales: [] });
  const [tenantSuperAdmins, setTenantSuperAdmins] = useState<GobernanzaFiltroTenantSuperAdminOpcion[]>([]);
  const [tenantGlobales, setTenantGlobales] = useState<GobernanzaFiltroTenantGlobalOpcion[]>([]);
  const [usuarios, setUsuarios] = useState<GobernanzaFiltroUsuarioOpcion[]>([]);
  const [catalogosLoading, setCatalogosLoading] = useState(false);
  const [ramaLoading, setRamaLoading] = useState(false);
  const ramaKey = JSON.stringify(tenantSuperAdminIds);

  useEffect(() => {
    if (!activo) { setCatalogosLoading(false); return; }
    let vigente = true;
    setCatalogosLoading(true);
    setRoleOptions({ roles: [], rolesGlobales: [] });
    setTenantSuperAdmins([]);
    void Promise.allSettled([
      obtenerOpcionesRolesBotones().then((data) => { if (vigente) setRoleOptions(data); }),
      fetchGobernanzaModuloFiltrosOpciones().then((data) => {
        if (vigente) setTenantSuperAdmins(data?.tenantSuperAdmins ?? []);
      }),
    ]).then((results) => {
      if (!vigente) return;
      for (const result of results) {
        if (result.status === 'rejected') toast.error(result.reason instanceof Error
          ? result.reason.message : 'No se pudieron cargar las opciones de alcance');
      }
      setCatalogosLoading(false);
    });
    return () => { vigente = false; };
  }, [activo]);

  useEffect(() => {
    setTenantGlobales([]);
    setUsuarios([]);
    const ids: string[] = JSON.parse(ramaKey);
    if (!activo || ids.length === 0) { setRamaLoading(false); return; }
    let vigente = true;
    setRamaLoading(true);
    void Promise.all(ids.map((id) => fetchGobernanzaModuloFiltrosOpciones(id)))
      .then((responses) => {
        if (!vigente) return;
        const unique = <T extends { iud: string }>(rows: T[]): T[] => [...new Map(rows.map((row) => [row.iud, row])).values()];
        setTenantGlobales(unique(responses.flatMap((data) => data?.tenantGlobales ?? [])));
        setUsuarios(unique(responses.flatMap((data) => data?.usuarios ?? [])));
      })
      .catch((error) => { if (vigente) toast.error(error instanceof Error ? error.message : 'No se pudo cargar la rama del tenant'); })
      .finally(() => { if (vigente) setRamaLoading(false); });
    return () => { vigente = false; };
  }, [activo, ramaKey]);

  return { roleOptions, tenantSuperAdmins, tenantGlobales, usuarios, scopeLoading: catalogosLoading || ramaLoading };
}

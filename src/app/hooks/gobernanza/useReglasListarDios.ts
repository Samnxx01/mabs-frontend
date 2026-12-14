import React, { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';
import {
  listarReglasDiosPorTenant,
  listarSaAlcanceDios,
  type ReglaDios,
  type SaAlcanceDiosItem,
} from '@/app/services/reglasGobernanzaDiosService';
import { resumenReglasDios, separarTenantsDios } from '@/app/services/gobernanza/conteosGobernanza';
type Fase = 'idle' | 'loading' | 'error';

export function useReglasListarDios() {
  const [faseSa, setFaseSa] = useState<Fase>('idle');
  const [tenants, setTenants] = useState<SaAlcanceDiosItem[]>([]);
  const [errorSa, setErrorSa] = useState<string | null>(null);

  const [tenantSelId, setTenantSelId] = useState('');

  const [faseReglas, setFaseReglas] = useState<Fase>('idle');
  const [reglas, setReglas] = useState<ReglaDios[]>([]);
  const [totalReglas, setTotalReglas] = useState(0);
  const [errorReglas, setErrorReglas] = useState<string | null>(null);

  const [soloActivas, setSoloActivas] = useState(false);

  useEffect(() => {
    setFaseSa('loading');
    listarSaAlcanceDios()
      .then((res) => { setTenants(res.tenants ?? []); setFaseSa('idle'); })
      .catch((err) => {
        const msg = String(err?.message ?? 'Error cargando tenants');
        setErrorSa(msg);
        setFaseSa('error');
        toast.error(msg);
      });
  }, []);

  const cargarReglas = useCallback((saId: string) => {
    if (!saId) return;
    setFaseReglas('loading');
    setErrorReglas(null);
    setReglas([]);
    setTotalReglas(0);
    listarReglasDiosPorTenant(saId)
      .then((res) => {
        setReglas(res.reglas ?? []);
        setTotalReglas(res.total ?? 0);
        setFaseReglas('idle');
        toast.success(`${res.total ?? 0} regla${(res.total ?? 0) !== 1 ? 's' : ''} cargada${(res.total ?? 0) !== 1 ? 's' : ''}`);
      })
      .catch((err) => {
        const msg = String(err?.message ?? 'Error cargando reglas');
        setErrorReglas(msg);
        setFaseReglas('error');
        toast.error(msg);
      });
  }, []);

  const handleTenantChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const id = e.target.value;
    setTenantSelId(id);
    setSoloActivas(false);
    if (id) cargarReglas(id);
    else { setReglas([]); setFaseReglas('idle'); }
  };

  const { tenantsManipulables, tenantsBloqueados } = separarTenantsDios(tenants);

  const { reglasFiltradas, totalVistas, totalAcciones, hayDesactivadas } = resumenReglasDios(reglas, soloActivas);

    return {
    faseSa,
    tenants,
    errorSa,
    tenantSelId,
    faseReglas,
    reglas,
    totalReglas,
    errorReglas,
    soloActivas,
    setSoloActivas,
    cargarReglas,
    handleTenantChange,
    tenantsManipulables,
    tenantsBloqueados,
    reglasFiltradas,
    totalVistas,
    totalAcciones,
    hayDesactivadas,
  };
}

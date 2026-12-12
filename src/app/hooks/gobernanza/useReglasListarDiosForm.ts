import { useGuardiaReglasDios } from './useGuardiaReglasDios';
import React, { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';
import type { Fase } from '@/app/types/gobernanza/reglasDiosForm';
import {
  listarReglasDiosPorTenant,
  listarSaAlcanceDios,
  type ReglaDios,
  type SaAlcanceDiosItem,
} from '@/app/services/reglasGobernanzaDiosService';
import { resumenReglasDios, separarTenantsDios } from '@/app/services/gobernanza/conteosGobernanza';

/** Coordina cargas y operaciones de reglas por tenant, sin JSX. */
export function useReglasListarDiosForm() {
  const guardia = useGuardiaReglasDios();
  // Arranca en 'loading': el efecto de abajo siempre consulta los tenants al montar, así no hace falta un setState síncrono dentro del efecto.
  const [faseSa, setFaseSa] = useState<Fase>('loading');
  const [tenants, setTenants] = useState<SaAlcanceDiosItem[]>([]);
  const [errorSa, setErrorSa] = useState<string | null>(null);

  const [tenantSelId, setTenantSelId] = useState('');

  const [faseReglas, setFaseReglas] = useState<Fase>('idle');
  const [reglas, setReglas] = useState<ReglaDios[]>([]);
  const [totalReglas, setTotalReglas] = useState(0);
  const [errorReglas, setErrorReglas] = useState<string | null>(null);

  const [soloActivas, setSoloActivas] = useState(false);

  useEffect(() => {
    let vigente = true;
    listarSaAlcanceDios()
      .then((res) => { if (!vigente) return; setTenants(res.tenants ?? []); setFaseSa('idle'); })
      .catch((err) => {
        if (!vigente) return;
        const msg = String(err?.message ?? 'Error cargando tenants');
        setErrorSa(msg);
        setFaseSa('error');
        toast.error(msg);
      });
    return () => { vigente = false; };
  }, []);

  const cargarReglas = useCallback((saId: string) => {
    const lectura = guardia.iniciarLectura(saId);
    if (!lectura) return;
    setFaseReglas('loading');
    setErrorReglas(null);
    setReglas([]);
    setTotalReglas(0);
    listarReglasDiosPorTenant(saId)
      .then((res) => {
        if (!guardia.esLecturaActual(lectura)) return;
        setReglas(res.reglas ?? []);
        setTotalReglas(res.total ?? 0);
        setFaseReglas('idle');
        toast.success(`${res.total ?? 0} regla${(res.total ?? 0) !== 1 ? 's' : ''} cargada${(res.total ?? 0) !== 1 ? 's' : ''}`);
      })
      .catch((err) => {
        if (!guardia.esLecturaActual(lectura)) return;
        const msg = String(err?.message ?? 'Error cargando reglas');
        setErrorReglas(msg);
        setFaseReglas('error');
        toast.error(msg);
      });
  }, [guardia]);

  const handleTenantChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const id = e.target.value;
    guardia.seleccionarTenant(id);
    setTenantSelId(id);
    setSoloActivas(false);
    if (id) cargarReglas(id);
    else { setReglas([]); setFaseReglas('idle'); }
  };

  const { tenantsManipulables, tenantsBloqueados } = separarTenantsDios(tenants);

  const { reglasFiltradas, totalVistas, totalAcciones, hayDesactivadas } = resumenReglasDios(reglas, soloActivas);

  return { faseSa, tenants, errorSa, tenantSelId, faseReglas, reglas, totalReglas, errorReglas, soloActivas, setSoloActivas, cargarReglas, handleTenantChange, tenantsManipulables, tenantsBloqueados, reglasFiltradas, totalVistas, totalAcciones, hayDesactivadas };
}

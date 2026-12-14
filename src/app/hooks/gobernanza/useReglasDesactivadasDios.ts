import React, { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';
import {
  activarReglaDiosPorId,
  listarReglasDesactivadasDiosPorTenant,
  listarSaAlcanceDios,
  type ReglaDios,
  type SaAlcanceDiosItem,
} from '@/app/services/reglasGobernanzaDiosService';
type Fase = 'idle' | 'loading' | 'error';
export interface ActivarConfirm { reglaId: string; tenantId: string; }

export function useReglasDesactivadasDios() {
  const [faseSa, setFaseSa] = useState<Fase>('idle');
  const [tenants, setTenants] = useState<SaAlcanceDiosItem[]>([]);
  const [errorSa, setErrorSa] = useState<string | null>(null);
  const [tenantSelId, setTenantSelId] = useState('');

  const [faseReglas, setFaseReglas] = useState<Fase>('idle');
  const [reglas, setReglas] = useState<ReglaDios[]>([]);
  const [errorReglas, setErrorReglas] = useState<string | null>(null);

  const [activando, setActivando] = useState<ActivarConfirm | null>(null);
  const [faseActivar, setFaseActivar] = useState<Fase>('idle');
  const [errorActivar, setErrorActivar] = useState<string | null>(null);
  const [activadas, setActivadas] = useState<string[]>([]);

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
    setActivando(null);
    setActivadas([]);
    setErrorActivar(null);
    listarReglasDesactivadasDiosPorTenant(saId)
      .then((res) => { setReglas(res.reglas ?? []); setFaseReglas('idle'); })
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
    if (id) cargarReglas(id);
    else { setReglas([]); setFaseReglas('idle'); }
  };

  const handleActivar = async () => {
    if (!activando) return;
    const rid = activando.reglaId;
    const toastId = toast.loading('Activando regla…');
    setFaseActivar('loading');
    setErrorActivar(null);
    try {
      await activarReglaDiosPorId(activando.tenantId, rid);
      setActivadas((prev) => [...prev, rid]);
      setReglas((prev) => prev.filter((r) => (r.iud ?? r._id) !== rid));
      setActivando(null);
      setFaseActivar('idle');
      toast.success(`Regla ${rid.slice(0, 8)}… reactivada correctamente`, { id: toastId });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err ?? 'Error al activar');
      setErrorActivar(msg);
      setFaseActivar('error');
      toast.error(msg, { id: toastId });
    }
  };

  const tenantsManipulables = tenants.filter((t) => t.puedeManipularDios);
  const tenantsBloqueados = tenants.filter((t) => !t.puedeManipularDios);

    return {
    faseSa,
    tenants,
    errorSa,
    tenantSelId,
    faseReglas,
    reglas,
    errorReglas,
    activando,
    setActivando,
    faseActivar,
    errorActivar,
    setErrorActivar,
    activadas,
    cargarReglas,
    handleTenantChange,
    handleActivar,
    tenantsManipulables,
    tenantsBloqueados,
  };
}

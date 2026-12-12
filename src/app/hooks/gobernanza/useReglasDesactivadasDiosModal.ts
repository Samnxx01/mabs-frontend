import { useGuardiaReglasDios } from './useGuardiaReglasDios';
import React, { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';
import type { Fase, ActivarConfirm } from '@/app/types/gobernanza/reglasDiosForm';
import {
  activarReglaDiosPorId,
  listarReglasDesactivadasDiosPorTenant,
  listarSaAlcanceDios,
  type ReglaDios,
  type SaAlcanceDiosItem,
} from '@/app/services/reglasGobernanzaDiosService';

/** Coordina cargas y operaciones de reglas por tenant, sin JSX. */
export function useReglasDesactivadasDiosModal() {
  const guardia = useGuardiaReglasDios();
  // Arranca en 'loading': el efecto de abajo siempre consulta los tenants al montar, así no hace falta un setState síncrono dentro del efecto.
  const [faseSa, setFaseSa] = useState<Fase>('loading');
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
    setActivando(null);
    setFaseActivar('idle');
    setActivadas([]);
    setErrorActivar(null);
    listarReglasDesactivadasDiosPorTenant(saId)
      .then((res) => {
        if (!guardia.esLecturaActual(lectura)) return;
        setReglas(res.reglas ?? []);
        setFaseReglas('idle');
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
    if (id) cargarReglas(id);
    else { setReglas([]); setFaseReglas('idle'); }
  };

  const handleActivar = async () => {
    if (!activando || activando.tenantId !== tenantSelId) return;
    const contexto = guardia.iniciarOperacion();
    if (!contexto) return;
    if (contexto.tenantId !== tenantSelId) { guardia.liberarOperacion(); return; }
    const rid = activando.reglaId;
    const toastId = toast.loading('Activando regla…');
    setFaseActivar('loading');
    setErrorActivar(null);
    try {
      await activarReglaDiosPorId(activando.tenantId, rid);
      if (!guardia.esScopeActual(contexto)) { toast.dismiss(toastId); return; }
      setActivadas((prev) => [...prev, rid]);
      setReglas((prev) => prev.filter((r) => (r.iud ?? r._id) !== rid));
      setActivando(null);
      setFaseActivar('idle');
      toast.success(`Regla ${rid.slice(0, 8)}… reactivada correctamente`, { id: toastId });
    } catch (err: unknown) {
      if (!guardia.esScopeActual(contexto)) { toast.dismiss(toastId); return; }
      const msg = err instanceof Error ? err.message : String(err ?? 'Error al activar');
      setErrorActivar(msg);
      setFaseActivar('error');
      toast.error(msg, { id: toastId });
    } finally {
      guardia.liberarOperacion();
    }
  };

  const tenantsManipulables = tenants.filter((t) => t.puedeManipularDios);
  const tenantsBloqueados = tenants.filter((t) => !t.puedeManipularDios);

  return { faseSa, tenants, errorSa, tenantSelId, faseReglas, reglas, errorReglas, activando, setActivando, faseActivar, errorActivar, setErrorActivar, activadas, cargarReglas, handleTenantChange, handleActivar, tenantsManipulables, tenantsBloqueados };
}

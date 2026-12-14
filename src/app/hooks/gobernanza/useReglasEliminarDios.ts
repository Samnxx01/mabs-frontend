import React, { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';
import {
  desactivarReglaDiosPorId,
  desactivarVistasEnRegla,
  eliminarReglaDiosPorId,
  listarReglasDiosPorTenant,
  listarSaAlcanceDios,
  type ReglaDios,
  type SaAlcanceDiosItem,
} from '@/app/services/reglasGobernanzaDiosService';
type Fase = 'idle' | 'loading' | 'error';
export type AccionRegla = 'desactivar' | 'eliminar';

export function useReglasEliminarDios() {
  const [faseSa, setFaseSa] = useState<Fase>('idle');
  const [tenants, setTenants] = useState<SaAlcanceDiosItem[]>([]);
  const [errorSa, setErrorSa] = useState<string | null>(null);

  const [tenantSelId, setTenantSelId] = useState('');

  const [faseReglas, setFaseReglas] = useState<Fase>('idle');
  const [reglas, setReglas] = useState<ReglaDios[]>([]);
  const [errorReglas, setErrorReglas] = useState<string | null>(null);

  const [confirmar, setConfirmar] = useState<{ id: string; accion: AccionRegla } | null>(null);
  const [faseAccion, setFaseAccion] = useState<Fase>('idle');
  const [errorAccion, setErrorAccion] = useState<string | null>(null);
  const [resultados, setResultados] = useState<{ id: string; accion: string }[]>([]);

  // Estado de selección de vistas (para el modo "Eliminar vistas")
  const [modoVistaId, setModoVistaId] = useState<string | null>(null);
  const [vistasSel, setVistasSel] = useState<Set<string>>(new Set());
  const [faseVistas, setFaseVistas] = useState<Fase>('idle');
  const [errorVistas, setErrorVistas] = useState<string | null>(null);

  useEffect(() => {
    setFaseSa('loading');
    setErrorSa(null);
    listarSaAlcanceDios()
      .then((res) => { setTenants(res.tenants ?? []); setFaseSa('idle'); })
      .catch((err) => {
        const msg = String(err?.message ?? 'Error cargando tenants SA');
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
    setConfirmar(null);
    setResultados([]);
    setErrorAccion(null);
    setModoVistaId(null);
    setVistasSel(new Set());
    listarReglasDiosPorTenant(saId)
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

  const handleConfirmar = async () => {
    if (!tenantSelId || !confirmar) return;
    const { id: reglaId, accion } = confirmar;
    const label = accion === 'desactivar' ? 'Desactivando' : 'Eliminando';
    const toastId = toast.loading(`${label} regla…`);
    setFaseAccion('loading');
    setErrorAccion(null);
    try {
      if (accion === 'desactivar') {
        await desactivarReglaDiosPorId(tenantSelId, reglaId);
        setReglas((prev) =>
          prev.map((r) => (r.iud === reglaId || r._id === reglaId ? { ...r, estado: false } : r))
        );
        toast.success(`Regla ${reglaId.slice(0, 8)}… desactivada`, { id: toastId });
      } else {
        await eliminarReglaDiosPorId(tenantSelId, reglaId);
        setReglas((prev) => prev.filter((r) => r.iud !== reglaId && r._id !== reglaId));
        toast.success(`Regla ${reglaId.slice(0, 8)}… eliminada permanentemente`, { id: toastId });
      }
      setResultados((prev) => [...prev, { id: reglaId, accion }]);
      setConfirmar(null);
      setFaseAccion('idle');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err ?? 'Error en la operación');
      setErrorAccion(msg);
      setFaseAccion('error');
      toast.error(msg, { id: toastId });
    }
  };

  const handleDesactivarVistas = async () => {
    if (!modoVistaId || vistasSel.size === 0) return;
    const reglaId = modoVistaId;
    const vistaIds = [...vistasSel];
    const toastId = toast.loading(`Desactivando ${vistaIds.length} vista${vistaIds.length !== 1 ? 's' : ''}…`);
    setFaseVistas('loading');
    setErrorVistas(null);
    try {
      await desactivarVistasEnRegla(reglaId, vistaIds);
      // Remover las vistas desactivadas del array local
      setReglas((prev) =>
        prev.map((r) => {
          if (r.iud !== reglaId && r._id !== reglaId) return r;
          return {
            ...r,
            recurso: (r.recurso ?? []).filter(
              (v) => !vistaIds.includes(v._id ?? '') && !vistaIds.includes(v.iud ?? '')
            ),
          };
        })
      );
      setResultados((prev) => [
        ...prev,
        { id: reglaId, accion: `${vistaIds.length} vista${vistaIds.length !== 1 ? 's' : ''} desactivada${vistaIds.length !== 1 ? 's' : ''}` },
      ]);
      toast.success(`${vistaIds.length} vista${vistaIds.length !== 1 ? 's' : ''} desactivada${vistaIds.length !== 1 ? 's' : ''}`, { id: toastId });
      setModoVistaId(null);
      setVistasSel(new Set());
      setFaseVistas('idle');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err ?? 'Error desactivando vistas');
      setErrorVistas(msg);
      setFaseVistas('error');
      toast.error(msg, { id: toastId });
    }
  };

  const toggleVistaId = useCallback((id: string) => {
    setVistasSel((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  const selectAllVistas = useCallback((ids: string[]) => {
    setVistasSel(new Set(ids));
  }, []);

  const clearAllVistas = useCallback(() => {
    setVistasSel(new Set());
  }, []);

  const enterModoVistas = (rid: string) => {
    setModoVistaId(rid);
    setVistasSel(new Set());
    setErrorVistas(null);
    setConfirmar(null);
    setErrorAccion(null);
  };

  const salirModoVistas = () => {
    setModoVistaId(null);
    setVistasSel(new Set());
    setErrorVistas(null);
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
    confirmar,
    setConfirmar,
    faseAccion,
    errorAccion,
    setErrorAccion,
    resultados,
    modoVistaId,
    vistasSel,
    faseVistas,
    errorVistas,
    handleTenantChange,
    handleConfirmar,
    handleDesactivarVistas,
    toggleVistaId,
    selectAllVistas,
    clearAllVistas,
    enterModoVistas,
    salirModoVistas,
    tenantsManipulables,
    tenantsBloqueados,
  };
}

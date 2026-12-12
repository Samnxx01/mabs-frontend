/** @module Marcado de ramas, tenant globales, rutas, modulo y usuarios del modal. */
import { useEffect, type Dispatch, type SetStateAction } from 'react';
import type { UsuarioOption } from '@/app/services/routesService';
import type { InventarioTenantGlobalOpcion, InventarioTenantSuperAdminOpcion } from '@/app/services/inventarioService';
import { normalizePathKey } from '../../../inventario/inventarioFormularioPathMatch';
import { FormRow, normalizarIdApi } from '../inventarioFormulariosTenantModalTipos';
import type { RamasFormulariosTenant } from './useRamasFormulariosTenant';

interface SeleccionFormulariosOpciones {
  ramas: RamasFormulariosTenant;
  needleSa: string;
  filteredTenantSuperAdmins: InventarioTenantSuperAdminOpcion[];
  filteredTenantGlobales: InventarioTenantGlobalOpcion[];
  filteredRutas: FormRow[];
  filteredUsuarios: UsuarioOption[];
  moduleRouteMatches: Array<{ path: string; route?: FormRow | null }>;
  selectedRutas: Record<string, boolean>;
  setSelectedRutas: Dispatch<SetStateAction<Record<string, boolean>>>;
  setRutaContextoId: Dispatch<SetStateAction<string | null>>;
  setModuloParametrizarPath: Dispatch<SetStateAction<string | null>>;
}

/** Los `selectAll*Visible` solo afectan lo que dejan ver los filtros. */
export function useSeleccionFormulariosTenant({ ramas, needleSa, filteredTenantSuperAdmins, filteredTenantGlobales, filteredRutas, filteredUsuarios, moduleRouteMatches, selectedRutas, setSelectedRutas, setRutaContextoId, setModuloParametrizarPath }: SeleccionFormulariosOpciones) {
  const { saArbolRama, seleccionSaId, setSeleccionSaId, selectedSaIds, setSelectedSaIds, selectedUsuarios, setSelectedUsuarios, selectedTenantGlobales, setSelectedTenantGlobales, refreshRamasSeleccionadas, refreshTarjetasConfig } = ramas;

  /** La ruta descrita en el panel derecho debe seguir marcada; si no, pasa a la primera marcada. */
  useEffect(() => {
    setRutaContextoId((ctx) => {
      if (ctx && selectedRutas[ctx]) return ctx;
      const ids = Object.entries(selectedRutas)
        .filter(([, v]) => v)
        .map(([k]) => k);
      return ids[0] ?? null;
    });
  }, [selectedRutas, setRutaContextoId]);

  const toggleSa = (id: string, checked: boolean): void => {
    setSelectedSaIds((prev) => {
      const next = { ...prev, [id]: checked };
      const marcados = Object.entries(next)
        .filter(([, v]) => v)
        .map(([k]) => k);
      if (checked) setSeleccionSaId(id);
      else if (seleccionSaId === id) setSeleccionSaId(marcados[marcados.length - 1] || '');
      void refreshRamasSeleccionadas(marcados);
      void refreshTarjetasConfig(marcados[marcados.length - 1] || undefined);
      return next;
    });
  };

  const selectAllSaVisible = (checked: boolean): void => {
    const visibles = filteredTenantSuperAdmins;
    if (checked) {
      const next: Record<string, boolean> = { ...selectedSaIds };
      visibles.forEach((t) => {
        next[t.iud] = true;
      });
      const marcados = Object.entries(next)
        .filter(([, v]) => v)
        .map(([k]) => k);
      setSelectedSaIds(next);
      if (marcados.length) setSeleccionSaId(marcados[marcados.length - 1]);
      void refreshRamasSeleccionadas(marcados);
      return;
    }

    if (needleSa.trim()) {
      const next = { ...selectedSaIds };
      visibles.forEach((t) => {
        delete next[t.iud];
      });
      const marcados = Object.entries(next)
        .filter(([, v]) => v)
        .map(([k]) => k);
      setSelectedSaIds(next);
      setSeleccionSaId(marcados[marcados.length - 1] || '');
      void refreshRamasSeleccionadas(marcados);
      return;
    }

    setSelectedSaIds({});
    setSeleccionSaId('');
    void refreshRamasSeleccionadas([]);
  };

  const toggleRuta = (id: string, checked: boolean): void => {
    setSelectedRutas((prev) => ({ ...prev, [id]: checked }));
    if (checked) setRutaContextoId(id);
  };

  const toggleModuloParametrizar = (modulePath: string, checked: boolean): void => {
    if (checked) {
      const match = moduleRouteMatches.find((m) => normalizePathKey(m.path) === normalizePathKey(modulePath));
      setModuloParametrizarPath(modulePath);
      if (match?.route) {
        setSelectedRutas({ [match.route.id]: true });
        setRutaContextoId(match.route.id);
      } else {
        setSelectedRutas({});
        setRutaContextoId(null);
      }
      return;
    }
    else setModuloParametrizarPath((prev) => (prev === modulePath ? null : prev));
  };

  const toggleUsuario = (id: string, checked: boolean): void => {
    setSelectedUsuarios((prev) => ({ ...prev, [id]: checked }));
  };

  const toggleTenantGlobal = (id: string, checked: boolean): void => {
    setSelectedTenantGlobales((prev) => ({ ...prev, [id]: checked }));
  };

  const selectAllTenantGlobalVisible = (checked: boolean): void => {
    const next: Record<string, boolean> = { ...selectedTenantGlobales };
    filteredTenantGlobales.forEach((t) => {
      next[t.iud] = checked;
    });
    setSelectedTenantGlobales(next);
  };

  const selectAllSaArbolVisible = (checked: boolean): void => {
    const ids = saArbolRama.map((t) => normalizarIdApi(t.iud)).filter(Boolean);
    if (!ids.length) return;
    setSelectedSaIds((prev) => {
      const next = { ...prev };
      ids.forEach((id) => {
        next[id] = checked;
      });
      const marcados = Object.entries(next)
        .filter(([, v]) => v)
        .map(([k]) => k);
      void refreshRamasSeleccionadas(marcados);
      return next;
    });
  };

  const selectAllRutasVisible = (checked: boolean): void => {
    const next: Record<string, boolean> = { ...selectedRutas };
    filteredRutas.forEach((r) => {
      next[r.id] = checked;
    });
    setSelectedRutas(next);
    if (checked && filteredRutas.length) setRutaContextoId(filteredRutas[0].id);
  };

  const selectAllUsuariosVisible = (checked: boolean): void => {
    const next: Record<string, boolean> = { ...selectedUsuarios };
    filteredUsuarios.forEach((u) => {
      next[u.iud] = checked;
    });
    setSelectedUsuarios(next);
  };

  return {
    toggleSa,
    selectAllSaVisible,
    toggleRuta,
    toggleModuloParametrizar,
    toggleUsuario,
    toggleTenantGlobal,
    selectAllTenantGlobalVisible,
    selectAllSaArbolVisible,
    selectAllRutasVisible,
    selectAllUsuariosVisible,
  };
}

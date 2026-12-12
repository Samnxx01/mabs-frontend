/** @module Aplica el alcance (rama, ruta, usuarios y modulo) de una tarjeta guardada y recarga las tarjetas. */
import { useCallback, useEffect, type Dispatch, type SetStateAction } from 'react';
import inventarioService, { type InventarioConfigTarjeta } from '@/app/services/inventarioService';
import { normalizePathKey } from '../../../inventario/inventarioFormularioPathMatch';
import { FormRow, normalizarIdApi, extraerSaIdsRamaDesdeOpciones, usuarioIdsDesdeFormulariosConfig, resolverRutaIdDesdeTarjetaConfig, InventarioFormulariosTenantModalProps } from '../inventarioFormulariosTenantModalTipos';
import type { RamasFormulariosTenant } from './useRamasFormulariosTenant';

interface TarjetaAlcanceOpciones {
  modules: NonNullable<InventarioFormulariosTenantModalProps['modules']>;
  focusTarjeta: InventarioFormulariosTenantModalProps['focusTarjeta'];
  openAutorizacion: boolean;
  rows: FormRow[];
  ramas: RamasFormulariosTenant;
  saIdsMarcados: string[];
  selectedTarjetaConfigId: string | null;
  setSelectedTarjetaConfigId: Dispatch<SetStateAction<string | null>>;
  setSelectedRutas: Dispatch<SetStateAction<Record<string, boolean>>>;
  setRutaContextoId: Dispatch<SetStateAction<string | null>>;
  setModuloParametrizarPath: Dispatch<SetStateAction<string | null>>;
}

/** Con una tarjeta en foco, la aplica sola cuando ya cargaron las tarjetas. */
export function useTarjetaAlcanceFormulariosTenant({ modules, focusTarjeta, openAutorizacion, rows, ramas, saIdsMarcados, selectedTarjetaConfigId, setSelectedTarjetaConfigId, setSelectedRutas, setRutaContextoId, setModuloParametrizarPath }: TarjetaAlcanceOpciones) {
  const { tarjetasConfig, seleccionSaId, setSelectedSaIds, setSeleccionSaId, setSelectedUsuarios, refreshRamasSeleccionadas, refreshTarjetasConfig } = ramas;

  const aplicarAlcanceDesdeTarjetaConfig = useCallback(
    async (tarjeta: InventarioConfigTarjeta) => {
      setSelectedTarjetaConfigId(tarjeta.id);

      const saId = normalizarIdApi(tarjeta.tenantSuperAdminId);
      if (saId) {
        const preview = await inventarioService.obtenerFormulariosAutorizacionOpciones(saId);
        const branchSaIds = extraerSaIdsRamaDesdeOpciones(
          preview.saArbolRama || [],
          preview.jerarquiaSaCounters || [],
          saId,
        );
        const saTargets = branchSaIds.length ? branchSaIds : [saId];
        setSelectedSaIds(Object.fromEntries(saTargets.map((id) => [id, true])));
        setSeleccionSaId(saId);
        await refreshRamasSeleccionadas(saTargets);
        await refreshTarjetasConfig(saId);
      }

      const rutaId = resolverRutaIdDesdeTarjetaConfig(tarjeta, rows);
      if (rutaId) {
        setSelectedRutas({ [rutaId]: true });
        setRutaContextoId(rutaId);
        const row = rows.find((r) => normalizarIdApi(r.id) === rutaId);
        if (row) {
          const usuarioIds = usuarioIdsDesdeFormulariosConfig([row]);
          if (usuarioIds.length) {
            setSelectedUsuarios((prev) => {
              const next = { ...prev };
              usuarioIds.forEach((uid) => {
                next[uid] = true;
              });
              return next;
            });
          }
        }
      }

      if (tarjeta.moduloPath) {
        const mod = modules.find(
          (m) => normalizePathKey(m.path) === normalizePathKey(tarjeta.moduloPath || ''),
        );
        if (mod) setModuloParametrizarPath(mod.path);
      } else if (tarjeta.path) {
        const mod = modules.find((m) => normalizePathKey(m.path) === normalizePathKey(tarjeta.path));
        if (mod) setModuloParametrizarPath(mod.path);
      }
    },
    [rows, modules, refreshRamasSeleccionadas, refreshTarjetasConfig, setSelectedTarjetaConfigId, setSelectedSaIds, setSeleccionSaId, setSelectedRutas, setRutaContextoId, setSelectedUsuarios, setModuloParametrizarPath],
  );

  useEffect(() => {
    if (!openAutorizacion) return;
    const saQuery = saIdsMarcados[0] || seleccionSaId || undefined;
    void refreshTarjetasConfig(saQuery);
  }, [openAutorizacion, saIdsMarcados, seleccionSaId, refreshTarjetasConfig]);

  useEffect(() => {
    if (!openAutorizacion || !tarjetasConfig.length) return;
    const focusId = normalizarIdApi(focusTarjeta?.tarjetaId);
    if (!focusId) return;
    const tarjeta = tarjetasConfig.find((t) => normalizarIdApi(t.id) === focusId);
    if (!tarjeta) return;
    if (selectedTarjetaConfigId === tarjeta.id) return;
    void aplicarAlcanceDesdeTarjetaConfig(tarjeta);
  }, [
    openAutorizacion,
    tarjetasConfig,
    focusTarjeta?.tarjetaId,
    selectedTarjetaConfigId,
    aplicarAlcanceDesdeTarjetaConfig,
  ]);

  return { aplicarAlcanceDesdeTarjetaConfig };
}

/** @module Datos derivados del modulo y la tarjeta que se parametrizan. Sin llamadas al backend. */
import { useMemo } from 'react';
import type { InventarioConfigTarjeta } from '@/app/services/inventarioService';
import { normalizePathKey, resolveModuleCatalogToPathRow as resolveModuleRouteRow } from '../../../inventario/inventarioFormularioPathMatch';
import type { FormRow, InventarioFormulariosTenantModalProps } from '../inventarioFormulariosTenantModalTipos';

interface ModuloFormulariosOpciones {
  modules: NonNullable<InventarioFormulariosTenantModalProps['modules']>;
  focusTarjeta: InventarioFormulariosTenantModalProps['focusTarjeta'];
  rows: FormRow[];
  rutaContextoId: string | null;
  moduloParametrizarPath: string | null;
  tarjetasConfig: InventarioConfigTarjeta[];
  selectedTarjetaConfigId: string | null;
}

/** Cruza el catalogo de modulos con las rutas cargadas y las tarjetas guardadas. */
export function useModuloFormulariosTenant({ modules, focusTarjeta, rows, rutaContextoId, moduloParametrizarPath, tarjetasConfig, selectedTarjetaConfigId }: ModuloFormulariosOpciones) {
  const moduleRouteMatches = useMemo(() => {
    return modules.map((module) => {
      const { row, kind } = resolveModuleRouteRow(module.path, rows, { tab: module.tab });
      return {
        ...module,
        route: row,
        matchKind: kind,
      };
    });
  }, [modules, rows]);

  const rutaContextoRow = useMemo(
    () => (rutaContextoId ? rows.find((r) => r.id === rutaContextoId) ?? null : null),
    [rutaContextoId, rows],
  );

  const tituloCatalogoParaContexto = useMemo(() => {
    if (moduloParametrizarPath) {
      const m = modules.find((x) => x.path === moduloParametrizarPath);
      if (m) return m.title;
    }
    if (!rutaContextoRow) return null;
    const exact = modules.find(
      (m) => normalizePathKey(m.path) === normalizePathKey(rutaContextoRow.path),
    );
    if (exact) return exact.title;
    for (const m of modules) {
      const { row } = resolveModuleRouteRow(m.path, rows);
      if (row?.id === rutaContextoRow.id) return m.title;
    }
    return null;
  }, [rutaContextoRow, modules, rows, moduloParametrizarPath]);

  const moduloParametrizarInfo = useMemo(
    () => (moduloParametrizarPath ? modules.find((m) => m.path === moduloParametrizarPath) ?? null : null),
    [moduloParametrizarPath, modules],
  );

  const moduloParametrizarMatch = useMemo(
    () =>
      moduloParametrizarPath
        ? moduleRouteMatches.find((m) => normalizePathKey(m.path) === normalizePathKey(moduloParametrizarPath)) ?? null
        : null,
    [moduleRouteMatches, moduloParametrizarPath],
  );

  const moduloParametrizarTieneRuta = !modules.length || Boolean(moduloParametrizarMatch?.route);

  const tarjetaSeleccionadaAutorizacion = useMemo(() => {
    if (!selectedTarjetaConfigId) return null;
    return tarjetasConfig.find((t) => t.id === selectedTarjetaConfigId) ?? null;
  }, [selectedTarjetaConfigId, tarjetasConfig]);

  const focusTarjetaId = focusTarjeta?.tarjetaId;
  const tarjetaModuloActiva = useMemo(() => {
    if (tarjetaSeleccionadaAutorizacion) return tarjetaSeleccionadaAutorizacion;
    if (focusTarjetaId) {
      const byId = tarjetasConfig.find((t) => t.id === focusTarjetaId);
      if (byId) return byId;
    }
    if (!moduloParametrizarPath) return null;
    const key = normalizePathKey(moduloParametrizarPath);
    return (
      tarjetasConfig.find((t) => normalizePathKey(t.moduloPath || '') === key)
      ?? tarjetasConfig.find((t) => normalizePathKey(t.path || '') === key)
      ?? tarjetasConfig.find(
        (t) => moduloParametrizarInfo?.tab && t.tab === moduloParametrizarInfo.tab,
      )
      ?? null
    );
  }, [tarjetasConfig, moduloParametrizarPath, moduloParametrizarInfo, focusTarjetaId, tarjetaSeleccionadaAutorizacion]);

  return {
    moduleRouteMatches,
    rutaContextoRow,
    tituloCatalogoParaContexto,
    moduloParametrizarInfo,
    moduloParametrizarMatch,
    moduloParametrizarTieneRuta,
    tarjetaSeleccionadaAutorizacion,
    tarjetaModuloActiva,
  };
}

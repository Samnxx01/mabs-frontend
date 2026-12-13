import { useCallback, useMemo, useState } from 'react';
import { useAjustarAlCambiar } from '../../hooks/useAjustarAlCambiar';
import { normalizarIdApi, FormRow, InventarioFormulariosTenantModalProps } from './inventarioFormulariosTenantModalTipos';
import { useAperturaFormulariosTenant } from './formulariosTenant/useAperturaFormulariosTenant';
import { useCargaFormulariosTenant } from './formulariosTenant/useCargaFormulariosTenant';
import { useFiltrosFormulariosTenant } from './formulariosTenant/useFiltrosFormulariosTenant';
import { useGuardadoFormulariosTenant } from './formulariosTenant/useGuardadoFormulariosTenant';
import { useModuloFormulariosTenant } from './formulariosTenant/useModuloFormulariosTenant';
import { useRamasFormulariosTenant } from './formulariosTenant/useRamasFormulariosTenant';
import { useSeleccionFormulariosTenant } from './formulariosTenant/useSeleccionFormulariosTenant';
import { useTarjetaAlcanceFormulariosTenant } from './formulariosTenant/useTarjetaAlcanceFormulariosTenant';

/**
 * Estado, efectos y acciones de InventarioFormulariosTenantModal. Las llamadas HTTP van por los servicios;
 * el componente solo pinta con lo que devuelve este hook.
 *
 * Compone los hooks de `formulariosTenant/`: apertura, ramas, modulo, filtros, carga, tarjeta, seleccion y guardado.
 * El orden de las llamadas fija el orden de los efectos (carga, recarga de tarjetas, tarjeta en foco, ruta de contexto).
 */
export function useInventarioFormulariosTenantModal(props: InventarioFormulariosTenantModalProps) {
  const { modules: modulesRecibidos = [], onFormulariosAutorizacionApplied, focusModulePath = null, focusTarjeta = null, alcanceTenantSuperAdminId = null } = props;

  // El padre arma `modules` en cada render y de su identidad depende la recarga del catalogo, que borra la
  // seleccion: se conserva la misma lista mientras no cambie su contenido.
  const claveModules = JSON.stringify(modulesRecibidos.map((m) => [m.tab, m.title, m.description, m.path]));
  const [modules, setModules] = useState(modulesRecibidos);
  useAjustarAlCambiar([claveModules], () => setModules(modulesRecibidos));

  const { openParametrizacion, openAutorizacion, modalAbierto, setOpenParametrizacion, setOpenAutorizacion } = useAperturaFormulariosTenant(props);

  const ramas = useRamasFormulariosTenant();
  const { selectedSaIds, tarjetasConfig, tenantSuperAdmins, meta } = ramas;

  const [saving, setSaving] = useState(false);

  const [rows, setRows] = useState<FormRow[]>([]);

  const [selectedRutas, setSelectedRutas] = useState<Record<string, boolean>>({});

  /** Tarjeta elegida en inventarioconfigtarjetas para alcance + ruta en autorizacion. */
  const [selectedTarjetaConfigId, setSelectedTarjetaConfigId] = useState<string | null>(null);

  const [esDios, setEsDios] = useState(false);

  /** Ultima ruta marcada en el listado; el panel derecho describe esta fila. */
  const [rutaContextoId, setRutaContextoId] = useState<string | null>(null);

  /** Modulo del catalogo (path unico) sobre el que se declara la parametrizacion; obligatorio si hay `modules`. */
  const [moduloParametrizarPath, setModuloParametrizarPath] = useState<string | null>(null);

  const { moduleRouteMatches, rutaContextoRow, tituloCatalogoParaContexto, moduloParametrizarInfo, moduloParametrizarMatch, moduloParametrizarTieneRuta, tarjetaSeleccionadaAutorizacion, tarjetaModuloActiva } = useModuloFormulariosTenant({
    modules, focusTarjeta, rows, rutaContextoId, moduloParametrizarPath, tarjetasConfig, selectedTarjetaConfigId,
  });

  const usarSaMultiSelect = esDios && tenantSuperAdmins.length > 0;

  const saIdsMarcados = useMemo(
    () => Object.entries(selectedSaIds).filter(([, v]) => v).map(([k]) => k),
    [selectedSaIds],
  );

  const { limpiarFiltros, ...filtros } = useFiltrosFormulariosTenant({
    rows,
    totalModulos: modules.length,
    moduloParametrizarMatch,
    moduloParametrizarTieneRuta,
    tarjetasConfig,
    saIdsMarcados,
    tenantGlobales: ramas.tenantGlobales,
    selectedTenantGlobales: ramas.selectedTenantGlobales,
    tenantSuperAdmins,
    usuarios: ramas.usuarios,
  });

  useCargaFormulariosTenant({
    modules, focusModulePath, focusTarjeta, alcanceTenantSuperAdminId, openParametrizacion, openAutorizacion, modalAbierto,
    ramas, limpiarFiltros, setRows, setSelectedRutas, setRutaContextoId, setSelectedTarjetaConfigId, setModuloParametrizarPath, setEsDios,
  });

  const { aplicarAlcanceDesdeTarjetaConfig } = useTarjetaAlcanceFormulariosTenant({
    modules, focusTarjeta, openAutorizacion, rows, ramas, saIdsMarcados, selectedTarjetaConfigId,
    setSelectedTarjetaConfigId, setSelectedRutas, setRutaContextoId, setModuloParametrizarPath,
  });

  const seleccion = useSeleccionFormulariosTenant({
    ramas,
    needleSa: filtros.needleSa,
    filteredTenantSuperAdmins: filtros.filteredTenantSuperAdmins,
    filteredTenantGlobales: filtros.filteredTenantGlobales,
    filteredRutas: filtros.filteredRutas,
    filteredUsuarios: filtros.filteredUsuarios,
    moduleRouteMatches,
    selectedRutas,
    setSelectedRutas,
    setRutaContextoId,
    setModuloParametrizarPath,
  });

  const rutaIdsMarcados = useMemo(
    () => Object.entries(selectedRutas).filter(([, v]) => v).map(([k]) => k),
    [selectedRutas],
  );

  const resolverAlcanceDesdeFormulario = useCallback((): string[] => {
    const fromFocus = normalizarIdApi(focusTarjeta?.tenantSuperAdminId ?? null);
    const fromProp = normalizarIdApi(alcanceTenantSuperAdminId ?? null);
    const fromMeta = normalizarIdApi(
      meta?.tenantSuperAdminAnclaId || meta?.jwtTenantSuperAdminCanonicoId || '',
    );
    const id = fromFocus || fromProp || fromMeta;
    return id ? [id] : [];
  }, [
    focusTarjeta?.tenantSuperAdminId,
    alcanceTenantSuperAdminId,
    meta?.tenantSuperAdminAnclaId,
    meta?.jwtTenantSuperAdminCanonicoId,
  ]);

  const alcanceParametrizacionIds = useMemo(
    () => resolverAlcanceDesdeFormulario(),
    [resolverAlcanceDesdeFormulario],
  );

  const alcanceParametrizacionLabel = useMemo(() => {
    const id = alcanceParametrizacionIds[0];
    if (!id) return null;
    const sa = tenantSuperAdmins.find((t) => normalizarIdApi(t.iud) === id);
    return sa?.label || `TenantSuperAdmin …${id.slice(-8)}`;
  }, [alcanceParametrizacionIds, tenantSuperAdmins]);

  const mostrarSelectorSa =
    tenantSuperAdmins.length > 0 &&
    (Boolean(meta?.requiereParametrizacionTenantSuperAdmin) ||
      meta?.inventarioFormulariosModoAlcance === 'jwt_sa' ||
      meta?.inventarioFormulariosModoAlcance === 'dios_param' ||
      meta?.inventarioFormulariosModoAlcance === 'dios_param_jwt' ||
      meta?.inventarioFormulariosModoAlcance === 'dios_param_propietario' ||
      meta?.inventarioFormulariosModoAlcance === 'dios_multi_sa');

  const mostrarSelectorSaEnAutorizacion =
    mostrarSelectorSa && alcanceParametrizacionIds.length === 0;

  const { puedeGuardarParametrizacion, guardarParametrizacion, guardar } = useGuardadoFormulariosTenant({
    modules, onFormulariosAutorizacionApplied, ramas, rows, selectedRutas, rutaIdsMarcados, saIdsMarcados, usarSaMultiSelect,
    esDios, saving, setSaving, moduloParametrizarPath, selectedTarjetaConfigId, tarjetaSeleccionadaAutorizacion,
    tarjetaModuloActiva, alcanceParametrizacionIds, setOpenAutorizacion, setOpenParametrizacion,
  });

  return {
    openParametrizacion,
    openAutorizacion,
    setOpenParametrizacion,
    setOpenAutorizacion,
    moduleRouteMatches,
    rutaContextoRow,
    tituloCatalogoParaContexto,
    moduloParametrizarInfo,
    moduloParametrizarTieneRuta,
    tarjetaSeleccionadaAutorizacion,
    tarjetaModuloActiva,
    refreshRamasSeleccionadas: ramas.refreshRamasSeleccionadas,
    aplicarAlcanceDesdeTarjetaConfig,
    usarSaMultiSelect,
    saIdsMarcados,
    ...filtros,
    ...seleccion,
    rutaIdsMarcados,
    alcanceParametrizacionIds,
    alcanceParametrizacionLabel,
    mostrarSelectorSaEnAutorizacion,
    puedeGuardarParametrizacion,
    guardarParametrizacion,
    guardar,
    loading: ramas.loading,
    saving,
    rows,
    selectedRutas,
    setSelectedRutas,
    tenantGlobales: ramas.tenantGlobales,
    tenantSuperAdmins,
    saArbolRama: ramas.saArbolRama,
    jerarquiaSaCounters: ramas.jerarquiaSaCounters,
    usuarios: ramas.usuarios,
    selectedUsuarios: ramas.selectedUsuarios,
    seleccionSaId: ramas.seleccionSaId,
    selectedSaIds,
    setSelectedSaIds: ramas.setSelectedSaIds,
    selectedTenantGlobales: ramas.selectedTenantGlobales,
    tarjetasConfig,
    selectedTarjetaConfigId,
    esDios,
    meta,
    rutaContextoId,
    setRutaContextoId,
    moduloParametrizarPath,
  };
}

/** Forma del estado y acciones que devuelve `useInventarioFormulariosTenantModal` (la usan los componentes de sección). */
export type InventarioFormulariosTenantModalEstado = ReturnType<typeof useInventarioFormulariosTenantModal>;

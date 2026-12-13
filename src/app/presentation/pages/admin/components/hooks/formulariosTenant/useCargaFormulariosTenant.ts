/** @module Carga del catalogo de formularios al abrir el modal y reinicio de la seleccion anterior. */
import { useCallback, useEffect, useRef, type Dispatch, type SetStateAction } from 'react';
import { toast } from 'react-toastify';
import inventarioService from '@/app/services/inventarioService';
import { normalizePathKey } from '../../../inventario/inventarioFormularioPathMatch';
import { FormRow, normalizarIdApi, extraerSaIdsRamaDesdeOpciones, toCheckedMap, usuarioIdsDesdeFormulariosConfig, resolveFocusedRouteRow, resolveCatalogPathForFocus, InventarioFormulariosTenantModalProps } from '../inventarioFormulariosTenantModalTipos';
import type { RamasFormulariosTenant } from './useRamasFormulariosTenant';

interface CargaFormulariosOpciones {
  modules: NonNullable<InventarioFormulariosTenantModalProps['modules']>;
  focusModulePath: string | null;
  focusTarjeta: InventarioFormulariosTenantModalProps['focusTarjeta'];
  alcanceTenantSuperAdminId: string | null;
  openParametrizacion: boolean;
  openAutorizacion: boolean;
  modalAbierto: boolean;
  ramas: RamasFormulariosTenant;
  limpiarFiltros: () => void;
  setRows: Dispatch<SetStateAction<FormRow[]>>;
  setSelectedRutas: Dispatch<SetStateAction<Record<string, boolean>>>;
  setRutaContextoId: Dispatch<SetStateAction<string | null>>;
  setSelectedTarjetaConfigId: Dispatch<SetStateAction<string | null>>;
  setModuloParametrizarPath: Dispatch<SetStateAction<string | null>>;
  setEsDios: Dispatch<SetStateAction<boolean>>;
}

/** Cada apertura limpia la seleccion y vuelve a pedir el catalogo; en solo parametrizacion no pide tarjetas. */
export function useCargaFormulariosTenant({ modules, focusModulePath, focusTarjeta, alcanceTenantSuperAdminId, openParametrizacion, openAutorizacion, modalAbierto, ramas, limpiarFiltros, setRows, setSelectedRutas, setRutaContextoId, setSelectedTarjetaConfigId, setModuloParametrizarPath, setEsDios }: CargaFormulariosOpciones) {
  const { setLoading, setTarjetasConfig, setTenantSuperAdmins, setSaArbolRama, setJerarquiaSaCounters, setSelectedUsuarios, setMeta, setSelectedSaIds, setSeleccionSaId, setTenantGlobales, setUsuarios, setSelectedTenantGlobales } = ramas;

  /** Numero de la ultima carga pedida: la respuesta de una apertura anterior se descarta. */
  const turno = useRef(0);

  /** Carga catalogo de formularios y lista de SA (no pisa la seleccion multiple). */
  const loadCatalogo = useCallback(async () => {
    const miTurno = ++turno.current;
    setLoading(true);
    try {
      const saTarjeta = normalizarIdApi(
        focusTarjeta?.tenantSuperAdminId ?? alcanceTenantSuperAdminId ?? null,
      );
      const soloCatalogo = openParametrizacion && !openAutorizacion;
      const [data, tarjetasIniciales] = await Promise.all([
        inventarioService.obtenerFormulariosAutorizacionOpciones(
          saTarjeta || undefined,
          soloCatalogo ? { soloCatalogo: true } : undefined,
        ),
        soloCatalogo
          ? Promise.resolve([])
          : inventarioService.listarTarjetasConfig(saTarjeta || undefined).catch(() => []),
      ]);
      if (miTurno !== turno.current) return;
      setTarjetasConfig(tarjetasIniciales);
      const formRows: FormRow[] = (data.formularios || []).map((f) => ({
        id: f.id,
        name: f.name,
        path: f.path,
        tipoNodo: f.tipoNodo,
        formulariosConfig: f.formulariosConfig,
      }));
      const focusedRow = resolveFocusedRouteRow(formRows, focusTarjeta, focusModulePath);
      const selectedByModule: Record<string, boolean> = {};
      if (focusedRow) {
        selectedByModule[focusedRow.id] = true;
      } else if (focusModulePath || focusTarjeta) {
        /* tarjeta sin ruta resuelta: no marcar otras filas */
      } else {
        const modulePathSet = new Set(modules.map((module) => normalizePathKey(module.path)));
        formRows.forEach((row) => {
          if (modulePathSet.has(normalizePathKey(row.path))) selectedByModule[row.id] = true;
        });
      }
      const selectedRows = Object.keys(selectedByModule).length
        ? formRows.filter((row) => selectedByModule[row.id])
        : [];
      const usuariosParametrizados = usuarioIdsDesdeFormulariosConfig(selectedRows);
      setRows(formRows);
      setSelectedRutas(selectedByModule);
      setRutaContextoId(focusedRow?.id ?? selectedRows[0]?.id ?? null);
      setTenantSuperAdmins(data.tenantSuperAdmins || []);
      setSaArbolRama(data.saArbolRama || []);
      setJerarquiaSaCounters(data.jerarquiaSaCounters || []);
      setSelectedUsuarios(toCheckedMap(usuariosParametrizados));
      setEsDios(Boolean(data.policy?.esDios));
      setMeta(data.meta ?? null);

      const anclaMeta = data.meta?.tenantSuperAdminAnclaId ? String(data.meta.tenantSuperAdminAnclaId) : '';
      const ancla = saTarjeta || anclaMeta;
      const branchSaIds = extraerSaIdsRamaDesdeOpciones(
        data.saArbolRama || [],
        data.jerarquiaSaCounters || [],
        ancla,
      );
      if (branchSaIds.length > 0) {
        setSelectedSaIds(Object.fromEntries(branchSaIds.map((id) => [id, true])));
        setSeleccionSaId(ancla || branchSaIds[0]);
      } else if (ancla) {
        setSeleccionSaId(ancla);
        setSelectedSaIds({ [ancla]: true });
      } else {
        setSeleccionSaId('');
        setSelectedSaIds({});
      }

      const focusTarjetaId = normalizarIdApi(focusTarjeta?.tarjetaId);
      if (focusTarjetaId) {
        setSelectedTarjetaConfigId(focusTarjetaId);
      }

      setTenantGlobales(data.tenantGlobales || []);
      setUsuarios(data.usuarios || []);
      setSelectedTenantGlobales(
        toCheckedMap((data.tenantGlobales || []).map((t) => t.iud)),
      );
      if (usuariosParametrizados.length) {
        setSelectedUsuarios((prev) => {
          const next = { ...prev };
          usuariosParametrizados.forEach((id) => {
            next[id] = true;
          });
          return next;
        });
      }

      if (!data.policy?.esDios) {
        toast.info('Solo el rol DIOS puede persistir formulariosConfig en rutas. Podras revisar datos pero no guardar.');
      }
    } catch (e: unknown) {
      if (miTurno !== turno.current) return;
      const msg = e instanceof Error ? e.message : 'Error al cargar datos';
      toast.error(msg);
    } finally {
      if (miTurno === turno.current) setLoading(false);
    }
  }, [
    focusModulePath,
    focusTarjeta,
    alcanceTenantSuperAdminId,
    modules,
    openParametrizacion,
    openAutorizacion,
    setLoading, setTarjetasConfig, setTenantSuperAdmins, setSaArbolRama, setJerarquiaSaCounters, setSelectedUsuarios, setMeta,
    setSelectedSaIds, setSeleccionSaId, setTenantGlobales, setUsuarios, setSelectedTenantGlobales,
    setRows, setSelectedRutas, setRutaContextoId, setSelectedTarjetaConfigId, setEsDios,
  ]);

  useEffect(() => {
    if (!modalAbierto) return;
    limpiarFiltros();
    setSeleccionSaId('');
    setSelectedSaIds({});
    setSaArbolRama([]);
    setJerarquiaSaCounters([]);
    setTarjetasConfig([]);
    setSelectedTarjetaConfigId(null);
    setSelectedTenantGlobales({});
    const catalogMatch = resolveCatalogPathForFocus(focusTarjeta, focusModulePath, modules);
    setModuloParametrizarPath(catalogMatch);
    void loadCatalogo();
  }, [
    modalAbierto, loadCatalogo, focusModulePath, focusTarjeta, modules, limpiarFiltros,
    setSeleccionSaId, setSelectedSaIds, setSaArbolRama, setJerarquiaSaCounters, setTarjetasConfig,
    setSelectedTarjetaConfigId, setSelectedTenantGlobales, setModuloParametrizarPath,
  ]);
}

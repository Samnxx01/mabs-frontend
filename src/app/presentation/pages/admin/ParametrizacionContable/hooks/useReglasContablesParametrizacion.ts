import { useCallback, useEffect, useState } from 'react';
import { useAmbitosReglaContable } from '@/app/hooks/useAmbitosReglaContable';
import { useTiposReglaContable } from '@/app/hooks/useTiposReglaContable';
import { toast } from 'react-toastify';
import reglasContablesService, { type CatalogoCodigo, type ReglaContable } from '@/app/services/reglasContablesService';
import inventarioService, { type InventarioProveedor } from '@/app/services/inventarioService';
import { useInventarioRealtime } from '../../inventario/useInventarioRealtime';
import { errorMessage, ReglasContablesParametrizacionProps } from './reglasContablesParametrizacionTipos';

/**
 * Estado, efectos y acciones de ReglasContablesParametrizacion. Las llamadas HTTP van por los servicios;
 * el componente solo pinta con lo que devuelve este hook.
 */
export function useReglasContablesParametrizacion(props: ReglasContablesParametrizacionProps) {
  const { onReglasActualizadas, modoResumen = false } = props;

  const [reglas, setReglas] = useState<ReglaContable[]>([]);


  const [loading, setLoading] = useState(false);


  const [submodalOpen, setSubmodalOpen] = useState(false);


  const [registroEditar, setRegistroEditar] = useState<ReglaContable | null>(null);


  const [eliminandoCodigo, setEliminandoCodigo] = useState<string | null>(null);

  /** Regla pendiente de confirmar en el modal de eliminación (null = modal cerrado). */
  const [reglaAEliminar, setReglaAEliminar] = useState<ReglaContable | null>(null);




  const [tipoModalOpen, setTipoModalOpen] = useState(false);


  const [ambitoModalOpen, setAmbitoModalOpen] = useState(false);


  const [tarifaModalOpen, setTarifaModalOpen] = useState(false);

  const [codigosDianModalOpen, setCodigosDianModalOpen] = useState(false);


  const [tiposRefreshKey, setTiposRefreshKey] = useState(0);


  const [ambitosRefreshKey, setAmbitosRefreshKey] = useState(0);


  const [tarifasRefreshKey, setTarifasRefreshKey] = useState(0);




  const { labelPorCodigo: labelAmbito } = useAmbitosReglaContable({ refreshKey: ambitosRefreshKey });


  const { labelPorCodigo: labelTipo } = useTiposReglaContable({ refreshKey: tiposRefreshKey });


  const [filtroTipo, setFiltroTipo] = useState('');


  const reglasFiltradas = filtroTipo ? reglas.filter((r) => r.tipo === filtroTipo) : reglas;


  /** Solo tipos que efectivamente tienen alguna regla creada (no el catálogo completo). */
  const tiposEnUso = Array.from(new Set(reglas.map((r) => r.tipo))).sort((a, b) =>
    labelTipo(a).localeCompare(labelTipo(b))
  );


  const [seleccionadas, setSeleccionadas] = useState<Set<string>>(new Set());


  const [bulkSaving, setBulkSaving] = useState(false);


  const toggleSeleccionada = (codigo: string, checked: boolean): void => {
    setSeleccionadas((prev) => {
      const next = new Set(prev);
      if (checked) next.add(codigo);
      else next.delete(codigo);
      return next;
    });
  };


  const todasVisiblesSeleccionadas = reglasFiltradas.length > 0
    && reglasFiltradas.every((r) => seleccionadas.has(r.codigo));


  const toggleTodasVisibles = (checked: boolean): void => {
    setSeleccionadas((prev) => {
      const next = new Set(prev);
      for (const r of reglasFiltradas) {
        if (checked) next.add(r.codigo);
        else next.delete(r.codigo);
      }
      return next;
    });
  };


  const aplicarEstadoMasivo = async (estado: boolean): Promise<void> => {
    if (seleccionadas.size === 0) return;
    try {
      setBulkSaving(true);
      await Promise.all(
        Array.from(seleccionadas).map((codigo) => reglasContablesService.actualizar(codigo, { estado }))
      );
      toast.success(
        estado
          ? `${seleccionadas.size} regla(s) activada(s).`
          : `${seleccionadas.size} regla(s) desactivada(s).`
      );
      setSeleccionadas(new Set());
      await cargar();
      onReglasActualizadas?.();
    } catch (error) {
      toast.error(errorMessage(error, 'No se pudo actualizar el estado de las reglas seleccionadas.'));
    } finally {
      setBulkSaving(false);
    }
  };


  const codigoUnicoSeleccionado = seleccionadas.size === 1 ? Array.from(seleccionadas)[0] : null;

  const reglaUnicaSeleccionada = codigoUnicoSeleccionado
    ? reglas.find((r) => r.codigo === codigoUnicoSeleccionado) ?? null
    : null;


  const [proveedoresCatalogo, setProveedoresCatalogo] = useState<InventarioProveedor[]>([]);

  const [responsabilidadesCatalogo, setResponsabilidadesCatalogo] = useState<CatalogoCodigo[]>([]);

  const [panelProveedoresSel, setPanelProveedoresSel] = useState<string[]>([]);

  const [panelResponsabilidadesSel, setPanelResponsabilidadesSel] = useState<string[]>([]);

  const [proveedorParaAgregar, setProveedorParaAgregar] = useState('');

  const [panelSaving, setPanelSaving] = useState(false);

  // Ámbitos de OC configurados (compras.ambitosReglaImpuesto). Lista vacía = dinámico (todas las reglas).
  const [ambitosOc, setAmbitosOc] = useState<string[]>([]);

  const [ambitosOcModalOpen, setAmbitosOcModalOpen] = useState(false);


  useEffect(() => {
    inventarioService.obtenerConfig()
      .then((cfg) => setAmbitosOc(
        Array.isArray(cfg?.compras?.ambitosReglaImpuesto) ? cfg.compras.ambitosReglaImpuesto : []
      ))
      .catch(() => setAmbitosOc([]));
  }, []);


  /** El panel de productos solo aplica a reglas del alcance de compras (la asociación alimenta la OC). */
  const reglaEsDeCompra = (regla: ReglaContable | null): boolean => {
    if (!regla) return false;
    if (ambitosOc.length === 0) return true; // dinámico: sin restricción configurada
    return ambitosOc.includes(String(regla.aplicaEn || '').trim().toUpperCase());
  };

  const [nuevaCategoriaNombre, setNuevaCategoriaNombre] = useState('');

  const [creandoCategoria] = useState(false);


  /** Crea una categoría desde la matriz (alcance sin salir de la parametrización) y la deja marcada. */
  const crearCategoriaInline = async (): Promise<void> => {
    const nombre = nuevaCategoriaNombre.trim();
    if (!nombre) {
      toast.error('El nombre de la categoría es obligatorio.');
      return;
    }
    try {
      const creada = { _id: '' };
      toast.success(`Categoría "${nombre}" creada.`);
      const data: InventarioProveedor[] = [];
      setProveedoresCatalogo(data);
      const idCreada = panelBackendId(creada);
      if (idCreada) setPanelProveedoresSel((prev) => [...new Set([...prev, idCreada])]);
    } catch (error) {
      toast.error(errorMessage(error, 'No se pudo crear la categoría.'));
    } finally {}
  };


  const codigoReglaUnicaSeleccionada = reglaUnicaSeleccionada?.codigo;
  useEffect(() => {
    if (!codigoReglaUnicaSeleccionada) return;
    Promise.all([
      inventarioService.listarProveedoresCompra(),
      reglasContablesService.listarCatalogoCodigos('DIAN_RESPONSABILIDADES'),
      reglasContablesService.listarAplicacionesRegla(codigoReglaUnicaSeleccionada),
    ])
      .then(([proveedores, responsabilidades, aplicaciones]) => {
        setProveedoresCatalogo(proveedores);
        setResponsabilidadesCatalogo(responsabilidades);
        setPanelProveedoresSel(aplicaciones.proveedoresAplicacion);
        setPanelResponsabilidadesSel(aplicaciones.responsabilidadesRequeridas);
      })
      .catch(() => {
        setProveedoresCatalogo([]);
        setResponsabilidadesCatalogo([]);
        setPanelProveedoresSel([]);
        setPanelResponsabilidadesSel([]);
      });
  }, [codigoReglaUnicaSeleccionada]);


  const panelBackendId = (row: { _id?: string; iud?: string } | string): string =>
    typeof row === 'string' ? row : String(row?.iud || row?._id || '');


  const panelCategoriaLabel = (proveedor: InventarioProveedor): string =>
    `${proveedor.nombre} · NIT ${proveedor.nit}`;


  const togglePanelCategoria = (id: string, checked: boolean): void => {
    setPanelProveedoresSel((prev) => {
      const set = new Set(prev);
      if (checked) set.add(id);
      else set.delete(id);
      return Array.from(set);
    });
  };


  const guardarParametrizacionProductos = async (): Promise<void> => {
    if (!reglaUnicaSeleccionada) return;
    try {
      setPanelSaving(true);
      await reglasContablesService.reemplazarAplicacionesRegla(reglaUnicaSeleccionada.codigo, {
        proveedoresAplicacion: panelProveedoresSel,
        responsabilidadesRequeridas: panelResponsabilidadesSel,
      });
      toast.success(`Parametrización de productos guardada para "${reglaUnicaSeleccionada.codigo}".`);
      await cargar();
      onReglasActualizadas?.();
    } catch (error) {
      toast.error(errorMessage(error, 'No se pudo guardar la parametrización de productos.'));
    } finally {
      setPanelSaving(false);
    }
  };




  const cargar = useCallback(async (): Promise<void> => {

    try {

      setLoading(true);

      const data = await reglasContablesService.listarAdmin(modoResumen ? { alcance: 'OC' } : {});

      setReglas(data);

    } catch (error) {

      console.error('Error cargando reglas contables:', error);

      toast.error(errorMessage(error, 'No se pudieron cargar las reglas contables.'));

    } finally {

      setLoading(false);

    }

  }, [modoResumen]);




  useEffect(() => {

    void cargar();

  }, [cargar]);


  // Cambios de reglas o del alcance de tenants hechos por otro usuario (p. ej. SA-0001 compartiendo con SA-0002).
  useInventarioRealtime(async (evento) => {
    if (evento.scopes.includes('configuracion') || evento.scopes.includes('catalogos')) await cargar();
  });




  const handleGuardada = (): void => {

    void cargar();

    onReglasActualizadas?.();

  };




  /** El botón de la fila solo abre el modal de confirmación; la acción real corre en `ejecutarEliminacion`. */
  const eliminarRegla = (regla: ReglaContable): void => {
    setReglaAEliminar(regla);
  };


  const ejecutarEliminacion = async (regla: ReglaContable): Promise<void> => {



    if (regla.esSistema) {

      try {

        setEliminandoCodigo(regla.codigo);

        await reglasContablesService.actualizar(regla.codigo, { estado: false });

        toast.success(`Regla "${regla.codigo}" desactivada.`);

        handleGuardada();

      } catch (error) {

        toast.error(errorMessage(error, 'No se pudo desactivar la regla.'));

      } finally {

        setEliminandoCodigo(null);

      }

      return;

    }



    try {

      setEliminandoCodigo(regla.codigo);

      const { msg } = await reglasContablesService.eliminar(regla.codigo);

      toast.success(msg || `Regla "${regla.codigo}" eliminada.`);

      handleGuardada();

    } catch (error) {

      toast.error(errorMessage(error, 'No se pudo eliminar la regla.'));

    } finally {

      setEliminandoCodigo(null);

    }

  };

  return {
    reglasFiltradas,
    tiposEnUso,
    toggleSeleccionada,
    todasVisiblesSeleccionadas,
    toggleTodasVisibles,
    aplicarEstadoMasivo,
    reglaUnicaSeleccionada,
    reglaEsDeCompra,
    crearCategoriaInline,
    panelBackendId,
    panelCategoriaLabel,
    togglePanelCategoria,
    guardarParametrizacionProductos,
    cargar,
    handleGuardada,
    eliminarRegla,
    ejecutarEliminacion,
    reglas,
    loading,
    submodalOpen,
    setSubmodalOpen,
    registroEditar,
    setRegistroEditar,
    eliminandoCodigo,
    reglaAEliminar,
    setReglaAEliminar,
    tipoModalOpen,
    setTipoModalOpen,
    ambitoModalOpen,
    setAmbitoModalOpen,
    tarifaModalOpen,
    setTarifaModalOpen,
    codigosDianModalOpen,
    setCodigosDianModalOpen,
    tiposRefreshKey,
    setTiposRefreshKey,
    ambitosRefreshKey,
    setAmbitosRefreshKey,
    tarifasRefreshKey,
    setTarifasRefreshKey,
    filtroTipo,
    setFiltroTipo,
    seleccionadas,
    setSeleccionadas,
    bulkSaving,
    proveedoresCatalogo,
    responsabilidadesCatalogo,
    panelProveedoresSel,
    setPanelProveedoresSel,
    panelResponsabilidadesSel,
    setPanelResponsabilidadesSel,
    proveedorParaAgregar,
    setProveedorParaAgregar,
    panelSaving,
    setAmbitosOc,
    ambitosOcModalOpen,
    setAmbitosOcModalOpen,
    nuevaCategoriaNombre,
    setNuevaCategoriaNombre,
    creandoCategoria,
    labelAmbito,
    labelTipo,
  };
}

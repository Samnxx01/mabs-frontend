import React from 'react';
import { toast } from 'react-toastify';
import inventarioService, { type InventarioConfig, type InventarioLibroFiscalCatalogoHijo, type InventarioLibroFiscalConfig, type MonedaCopOption } from '@/app/services/inventarioService';
import { type CatalogoTenantModo } from '../InventarioLibroFiscalCatalogoTenantModal';
import { monedaCodigo, monedaId } from '../../inventario/monedaInventarioDraft';
import { useAjustarAlCambiar } from '../../hooks/useAjustarAlCambiar';
import { DraftLibroFiscal, blankDraft, clampPadding, periodosSugeridosParaCerrar, ConfigFicalesProps } from './configFicalesTipos';

/**
 * Estado, efectos y acciones de ConfigFicales. Las llamadas HTTP van por los servicios;
 * el componente solo pinta con lo que devuelve este hook.
 */
export function useConfigFicales(props: ConfigFicalesProps) {
  const { config, periodo, saving: savingProp, setPeriodo, cerrarPeriodo } = props;

  const [rows, setRows] = React.useState<InventarioLibroFiscalConfig[]>([]);

  const [draft, setDraft] = React.useState<DraftLibroFiscal>(blankDraft());

  const [tiposLibroCatalog, setTiposLibroCatalog] = React.useState<InventarioLibroFiscalCatalogoHijo[]>([]);

  const [periodicidadesCatalog, setPeriodicidadesCatalog] = React.useState<InventarioLibroFiscalCatalogoHijo[]>([]);

  const [monedasCop, setMonedasCop] = React.useState<MonedaCopOption[]>([]);

  const [catalogoTenantModal, setCatalogoTenantModal] = React.useState<CatalogoTenantModo | null>(null);

  const [configLocal, setConfigLocal] = React.useState<InventarioConfig | null>(null);

  const [periodoLocal, setPeriodoLocal] = React.useState('');

  const [loading, setLoading] = React.useState(false);

  const [saving, setSaving] = React.useState(false);

  const [savingPeriodo, setSavingPeriodo] = React.useState(false);

  const [error, setError] = React.useState('');

  const [formatosLibro, setFormatosLibro] = React.useState<InventarioLibroFiscalConfig | null>(null);


  const tiposLibroActivos = React.useMemo(
    () => tiposLibroCatalog.filter((row) => row.activo),
    [tiposLibroCatalog],
  );

  const periodicidadesActivas = React.useMemo(
    () => periodicidadesCatalog.filter((row) => row.activo),
    [periodicidadesCatalog],
  );

  const monedasActivas = React.useMemo(
    () => monedasCop.filter((row) => row.estadoMoneda !== false && monedaId(row)),
    [monedasCop],
  );

  const monedasPorId = React.useMemo(
    () => new Map(monedasActivas.map((moneda) => [monedaId(moneda), moneda])),
    [monedasActivas],
  );

  const catalogosListos = tiposLibroActivos.length > 0 && periodicidadesActivas.length > 0 && monedasActivas.length > 0;

  const configActiva = config !== undefined ? config : configLocal;

  const periodoActivo = periodo ?? periodoLocal;

  const savingContable = Boolean(savingProp || savingPeriodo);


  const periodosOpciones = React.useMemo(() => {
    const cerrados = new Set(configActiva?.periodosCerrados ?? []);
    return periodosSugeridosParaCerrar().filter((p) => !cerrados.has(p));
  }, [configActiva?.periodosCerrados]);


  const setPeriodoActivo = React.useCallback(
    (value: string) => {
      if (setPeriodo) {
        setPeriodo(value);
      } else {
        setPeriodoLocal(value);
      }
    },
    [setPeriodo],
  );


  const cargarConfig = React.useCallback(async () => {
    if (config !== undefined) return;
    try {
      const data = await inventarioService.obtenerConfig();
      setConfigLocal(data);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'No se pudo cargar la configuracion contable.');
    }
  }, [config]);


  const cargarCatalogos = React.useCallback(async () => {
    try {
      const [tipos, periodicidades, monedas] = await Promise.all([
        inventarioService.listarTiposLibroFiscalCatalogo(),
        inventarioService.listarPeriodicidadesLibroFiscalCatalogo(),
        inventarioService.listarMonedasCop(),
      ]);
      setTiposLibroCatalog(tipos);
      setPeriodicidadesCatalog(periodicidades);
      setMonedasCop(monedas);
    } catch (err) {
      setTiposLibroCatalog([]);
      setPeriodicidadesCatalog([]);
      setMonedasCop([]);
      toast.error(err instanceof Error ? err.message : 'No se pudieron cargar los catalogos de libros fiscales.');
    }
  }, []);


  const cargarLibros = React.useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await inventarioService.listarLibrosFiscales();
      setRows(data);
    } catch (err) {
      setRows([]);
      setError(err instanceof Error ? err.message : 'No se pudieron cargar los libros fiscales.');
    } finally {
      setLoading(false);
    }
  }, []);


  React.useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- carga asíncrona: la función escribe el estado al resolver la petición y el análisis estático la trata como síncrona; no hay reinicio síncrono que mover al render
    void cargarCatalogos();
    void cargarLibros();
  }, [cargarCatalogos, cargarLibros]);


  React.useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- carga asíncrona: la función escribe el estado al resolver la petición y el análisis estático la trata como síncrona; no hay reinicio síncrono que mover al render
    void cargarConfig();
  }, [cargarConfig]);


  const patchDraft = (partial: Partial<DraftLibroFiscal>): void => {
    setDraft((prev) => ({ ...prev, ...partial }));
  };


  const limpiarDraft = (): void => {
    const primeraMoneda = monedasActivas[0];
    setDraft({
      ...blankDraft(tiposLibroActivos[0]?.codigo, periodicidadesActivas[0]?.codigo),
      monedaId: primeraMoneda ? monedaId(primeraMoneda) : '',
      moneda: primeraMoneda ? monedaCodigo(primeraMoneda) : '',
    });
  };


  // Reajusta el borrador a las opciones vigentes cuando cambian los catálogos (durante el render, sin efecto).
  useAjustarAlCambiar([catalogosListos, tiposLibroActivos, periodicidadesActivas, monedasActivas, monedasPorId], () => {
    if (!catalogosListos) return;
    setDraft((prev) => {
      const tipoLibro = tiposLibroActivos.some((row) => row.codigo === prev.tipoLibro)
        ? prev.tipoLibro
        : tiposLibroActivos[0]?.codigo || '';
      const periodicidad = periodicidadesActivas.some((row) => row.codigo === prev.periodicidad)
        ? prev.periodicidad
        : periodicidadesActivas[0]?.codigo || '';
      const primeraMoneda = monedasActivas[0];
      const selectedMoneda = monedasPorId.has(prev.monedaId) ? prev.monedaId : primeraMoneda ? monedaId(primeraMoneda) : '';
      const selectedMonedaDoc = monedasPorId.get(selectedMoneda) || primeraMoneda;
      const selectedMonedaCodigo = selectedMonedaDoc ? monedaCodigo(selectedMonedaDoc) : '';
      if (tipoLibro === prev.tipoLibro && periodicidad === prev.periodicidad && selectedMoneda === prev.monedaId) return prev;
      return { ...prev, tipoLibro, periodicidad, monedaId: selectedMoneda, moneda: selectedMonedaCodigo };
    });
  }, { incluirMontaje: true });


  const agregarOActualizar = (): void => {
    const codigo = draft.codigo.trim().toUpperCase();
    const nombre = draft.nombre.trim();
    const prefijo = draft.prefijo.trim().toUpperCase();
    const anioFiscal = Number(draft.anioFiscal);

    if (!codigo) {
      toast.error('El codigo del libro fiscal es obligatorio.');
      return;
    }
    if (!nombre) {
      toast.error('El nombre del libro fiscal es obligatorio.');
      return;
    }
    if (!prefijo) {
      toast.error('El prefijo es obligatorio.');
      return;
    }
    if (!Number.isInteger(anioFiscal) || anioFiscal < 2000 || anioFiscal > 2100) {
      toast.error('El anio fiscal debe estar entre 2000 y 2100.');
      return;
    }
    if (!catalogosListos) {
      toast.error('Parametriza tipos de libro y periodicidades antes de agregar un libro fiscal.');
      return;
    }
    if (!tiposLibroActivos.some((row) => row.codigo === draft.tipoLibro)) {
      toast.error('Seleccione un tipo de libro parametrizado y activo.');
      return;
    }
    if (!periodicidadesActivas.some((row) => row.codigo === draft.periodicidad)) {
      toast.error('Seleccione una periodicidad parametrizada y activa.');
      return;
    }
    const monedaSeleccionada = monedasPorId.get(draft.monedaId);
    if (!monedaSeleccionada) {
      toast.error('Seleccione una moneda activa para el libro fiscal.');
      return;
    }

    const nextRow: InventarioLibroFiscalConfig = {
      ...draft,
      codigo,
      nombre,
      monedaId: monedaId(monedaSeleccionada),
      moneda: monedaCodigo(monedaSeleccionada),
      prefijo,
      padding: clampPadding(draft.padding),
      siguiente: Math.max(1, Number(draft.siguiente) || 1),
      anioFiscal,
      descripcion: String(draft.descripcion || '').trim(),
    };
    setRows((prev) => {
      const exists = prev.some((row) => row.id === nextRow.id || (row.codigo === nextRow.codigo && row.anioFiscal === nextRow.anioFiscal));
      const merged = exists
        ? prev.map((row) => (row.id === nextRow.id || (row.codigo === nextRow.codigo && row.anioFiscal === nextRow.anioFiscal) ? { ...row, ...nextRow, id: row.id } : row))
        : [...prev, nextRow];
      return merged.sort((a, b) => b.anioFiscal - a.anioFiscal || a.codigo.localeCompare(b.codigo));
    });
    limpiarDraft();
  };


  const editar = (row: InventarioLibroFiscalConfig): void => {
    setDraft({ ...row });
  };


  const eliminar = (id: string): void => {
    setRows((prev) => prev.filter((row) => row.id !== id));
    if (draft.id === id) limpiarDraft();
  };


  const toggleActivo = (id: string): void => {
    setRows((prev) => prev.map((row) => (row.id === id ? { ...row, activo: !row.activo } : row)));
  };


  const libroGuardadoParaCatalogos = React.useMemo(() => {
    if (draft.iud) return draft;
    return rows.find((row) => row.iud) || null;
  }, [draft, rows]);


  const abrirFormatos = (row?: InventarioLibroFiscalConfig | null): void => {
    const libro = row || libroGuardadoParaCatalogos;
    const libroId = String(libro?.iud || '').trim();
    if (!libro || !libroId) {
      toast.error('Guarda el libro fiscal antes de parametrizar formatos.');
      return;
    }
    setFormatosLibro(libro);
  };


  const guardar = async (): Promise<void> => {
    if (!catalogosListos) {
      toast.error('Parametriza tipos de libro y periodicidades antes de guardar libros fiscales.');
      return;
    }
    if (!rows.length) {
      toast.error('Agrega al menos un libro fiscal.');
      return;
    }
    if (rows.every((row) => !row.activo)) {
      toast.error('Debe existir al menos un libro fiscal activo.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      const saved = await inventarioService.guardarLibrosFiscales(rows);
      setRows(saved);
      limpiarDraft();
      toast.success('Libros fiscales guardados.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudieron guardar los libros fiscales.');
    } finally {
      setSaving(false);
    }
  };


  const cerrarPeriodoSeleccionado = async (): Promise<void> => {
    if (!/^\d{4}-\d{2}$/.test(periodoActivo)) {
      toast.error('Seleccione un periodo en formato YYYY-MM.');
      return;
    }

    setSavingPeriodo(true);
    try {
      if (cerrarPeriodo) {
        await cerrarPeriodo();
      } else {
        const periodosCerrados = await inventarioService.cerrarPeriodo(periodoActivo);
        setConfigLocal((prev) => prev ? { ...prev, periodosCerrados } : { metodoValuacion: 'PROMEDIO', periodosCerrados });
        setPeriodoLocal('');
        toast.success('Periodo contable cerrado.');
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'No se pudo cerrar el periodo contable.');
    } finally {
      setSavingPeriodo(false);
    }
  };


  const activos = rows.filter((row) => row.activo).length;

  const monedaNombre = (row: InventarioLibroFiscalConfig): string => {
    const monedaSeleccionada = monedasPorId.get(row.monedaId);
    return row.moneda || (monedaSeleccionada ? monedaCodigo(monedaSeleccionada) : '') || 'Sin moneda';
  };

  return {
    tiposLibroActivos,
    periodicidadesActivas,
    monedasActivas,
    monedasPorId,
    catalogosListos,
    configActiva,
    periodoActivo,
    savingContable,
    periodosOpciones,
    setPeriodoActivo,
    cargarCatalogos,
    patchDraft,
    limpiarDraft,
    agregarOActualizar,
    editar,
    eliminar,
    toggleActivo,
    abrirFormatos,
    guardar,
    cerrarPeriodoSeleccionado,
    activos,
    monedaNombre,
    rows,
    draft,
    catalogoTenantModal,
    setCatalogoTenantModal,
    loading,
    saving,
    savingPeriodo,
    error,
    formatosLibro,
    setFormatosLibro,
  };
}

import { useCallback, useEffect, useMemo, useState } from 'react';
import { toast } from 'react-toastify';
import { Boxes } from 'lucide-react';
import { type InventarioComprasConfig, type MetodoValuacion } from '@/app/services/inventarioService';
import inventarioService from '@/app/services/inventarioService';
import { useAuth } from '@/app/providers/AuthProvider';
import { esRolPrincipalSesionDios } from '@/app/utils/esDios';
import { useAmbitosReglaContable } from '@/app/hooks/useAmbitosReglaContable';
import { inventarioModulosParaGridConfig, inventarioTabsDesdeCatalogo, inventarioTenantSuperAdminIdDesdeUsuario, inventarioUsuarioTieneAnclaScope, type InventarioTabValue } from '../../inventario/inventarioModulosCatalog';
import { resolveMenuPathForCatalogModule } from '../../inventario/inventarioFormularioPathMatch';
import { FLUJO_COMPRAS_PASOS } from '../../inventario/inventarioComprasMensajes';
import { useInventarioTarjetasDinamicas } from '../../inventario/useInventarioTarjetasDinamicas';
import { useMetodosValuacionOpciones } from '../../inventario/useMetodosValuacionOpciones';
import { type InventarioAutorizacionFocusTarjeta } from '../InventarioFormulariosTenantModal';
import { useAjustarAlCambiar } from '../../hooks/useAjustarAlCambiar';
import { ConfigInventarioGridItem, EditarTarjetaFormState, ConfigInventarioProps } from './configInventarioTipos';

/**
 * Estado, efectos y acciones de ConfigInventario. Las llamadas HTTP van por los servicios;
 * el componente solo pinta con lo que devuelve este hook.
 */
export function useConfigInventario(props: ConfigInventarioProps) {
  const { config, actualizarMetodo, actualizarConfigCompras, filtroModulos } = props;

  const { user } = useAuth();

  const puedeEditarMetodoValuacion = inventarioUsuarioTieneAnclaScope(user);

  const {
    opciones: metodosValuacionOpciones,
    metodoActivo: metodoValuacionActivo,
    setMetodoActivo: setMetodoValuacionActivo,
    loading: cargandoMetodosValuacion,
    error: errorMetodosValuacion,
  } = useMetodosValuacionOpciones(config?.metodoValuacion);

  const tenantSuperAdminId = inventarioTenantSuperAdminIdDesdeUsuario(user);

  const esDios = esRolPrincipalSesionDios(user);

  const [recepcionAutomaticaLocal, setRecepcionAutomaticaLocal] = useState(false);

  const [ambitosReglaImpuestoLocal, setAmbitosReglaImpuestoLocal] = useState<string[]>([]);

  const { ambitos: ambitosCatalogo } = useAmbitosReglaContable();

  const [ayudaComprasOpen, setAyudaComprasOpen] = useState(false);

  const [modalParametrizacionOpen, setModalParametrizacionOpen] = useState(false);

  const [modalAutorizacionOpen, setModalAutorizacionOpen] = useState(false);

  const [modalFocusTarjeta, setModalFocusTarjeta] = useState<InventarioAutorizacionFocusTarjeta | null>(null);

  const [tarjetaBusyId, setTarjetaBusyId] = useState<string | null>(null);

  const [editarTarjetaOpen, setEditarTarjetaOpen] = useState(false);

  const [editarTarjetaSaving, setEditarTarjetaSaving] = useState(false);

  const [editarTarjetaForm, setEditarTarjetaForm] = useState<EditarTarjetaFormState | null>(null);

  const [paramMetodoOpen, setParamMetodoOpen] = useState(false);

  const [paramMetodoDraft, setParamMetodoDraft] = useState<MetodoValuacion>('PROMEDIO');

  const [paramMetodoAnioDraft, setParamMetodoAnioDraft] = useState(String(new Date().getFullYear()));

  const [paramMetodoSaving, setParamMetodoSaving] = useState(false);

  const recepcionAutomatica = recepcionAutomaticaLocal;

  const tabsCatalogo = useMemo(() => inventarioTabsDesdeCatalogo(), []);


  const abrirModalInventario = useCallback(
    (item: ConfigInventarioGridItem | null | undefined, modo: 'parametrizacion' | 'autorizacion') => {
      if (item) {
        setModalFocusTarjeta({
          catalogPath: item.catalogPath,
          menuPath: item.path,
          tab: item.tab,
          tarjetaId: item.tarjetaId,
          rutaId: item.rutaId ?? null,
          tenantSuperAdminId: item.tenantSuperAdminId ?? tenantSuperAdminId ?? null,
        });
      } else {
        setModalFocusTarjeta(
          tenantSuperAdminId
            ? { catalogPath: '', tenantSuperAdminId }
            : null,
        );
      }
      if (modo === 'parametrizacion') setModalParametrizacionOpen(true);
      else setModalAutorizacionOpen(true);
    },
    [tenantSuperAdminId],
  );


  const modulosGrid = useMemo(
    () => inventarioModulosParaGridConfig(filtroModulos ?? (() => true)),
    [filtroModulos],
  );


  const [pathsDesdeSeguridad, setPathsDesdeSeguridad] = useState<Partial<Record<InventarioTabValue, string>>>({});

  const { tarjetas: tarjetasDinamicas, refreshTarjetas } = useInventarioTarjetasDinamicas(user);


  const leerPathsDesdeSeguridad = useCallback((): Promise<void> => inventarioService
    .obtenerFormulariosAutorizacionOpciones(undefined, {
      soloCatalogo: true,
    })
    .then((data) => {
      const forms = data.formularios ?? [];
      const next: Partial<Record<InventarioTabValue, string>> = {};
      for (const m of modulosGrid) {
        const resolved = resolveMenuPathForCatalogModule(m.path, m.pathSegment, forms);
        if (resolved) next[m.tab] = resolved;
      }
      setPathsDesdeSeguridad(next);
    }), [modulosGrid]);


  /** Tras una acción: rutas del menú y luego las tarjetas, que pudieron cambiar. */
  const refreshPathsDesdeSeguridad = useCallback((): Promise<void> => leerPathsDesdeSeguridad()
    .then(() => refreshTarjetas())
    .catch(() => {
      setPathsDesdeSeguridad({});
    }), [leerPathsDesdeSeguridad, refreshTarjetas]);


  // Al montar solo las rutas: `useInventarioTarjetasDinamicas` ya pide las tarjetas por su cuenta.
  useEffect(() => {
    void leerPathsDesdeSeguridad().catch(() => {
      setPathsDesdeSeguridad({});
    });
  }, [leerPathsDesdeSeguridad]);


  // Espejo local de la configuración: se sincroniza durante el render cuando cambia el valor de origen.
  useAjustarAlCambiar(
    [config?.compras?.recepcionAutomatica],
    () => setRecepcionAutomaticaLocal(config?.compras?.recepcionAutomatica === true),
    { incluirMontaje: true },
  );


  useAjustarAlCambiar(
    [config?.compras?.ambitosReglaImpuesto],
    () => {
      const lista = config?.compras?.ambitosReglaImpuesto;
      setAmbitosReglaImpuestoLocal(Array.isArray(lista) ? lista : []);
    },
    { incluirMontaje: true },
  );


  const toggleAmbitoReglaImpuesto = async (codigo: string): Promise<void> => {
    const previa = ambitosReglaImpuestoLocal;
    const nueva = previa.includes(codigo)
      ? previa.filter((c) => c !== codigo)
      : [...previa, codigo];
    setAmbitosReglaImpuestoLocal(nueva);
    try {
      if (actualizarConfigCompras) {
        await actualizarConfigCompras({ recepcionAutomatica: recepcionAutomaticaLocal, ambitosReglaImpuesto: nueva });
      } else {
        await inventarioService.actualizarConfigCompras({ recepcionAutomatica: recepcionAutomaticaLocal, ambitosReglaImpuesto: nueva });
      }
      toast.success('Ámbitos de reglas de impuesto en OC actualizados.');
    } catch (error) {
      setAmbitosReglaImpuestoLocal(previa);
      toast.error(error instanceof Error ? error.message : 'No se pudo actualizar los ámbitos.');
    }
  };


  const guardarConfigCompras = async (compras: InventarioComprasConfig): Promise<void> => {
    const previous = recepcionAutomaticaLocal;
    setRecepcionAutomaticaLocal(compras.recepcionAutomatica);
    try {
      if (actualizarConfigCompras) {
        await actualizarConfigCompras(compras);
      } else {
        await inventarioService.actualizarConfigCompras(compras);
      }
      toast.success(
        compras.recepcionAutomatica
          ? FLUJO_COMPRAS_PASOS.configAutomatico
          : FLUJO_COMPRAS_PASOS.configManual,
        { autoClose: 8000 },
      );
    } catch (error) {
      setRecepcionAutomaticaLocal(previous);
      toast.error(error instanceof Error ? error.message : 'No se pudo actualizar la configuracion de compras.');
    }
  };


  const tarjetasGrid = useMemo((): ConfigInventarioGridItem[] => {
    if (!tarjetasDinamicas.length) {
      return modulosGrid.map((m) => ({
        ...m,
        catalogPath: m.path,
      }));
    }
    return tarjetasDinamicas
      .filter((tarjeta) => tarjeta.path && tarjeta.titulo)
      .sort((a, b) => Number(a.orden || 0) - Number(b.orden || 0) || a.titulo.localeCompare(b.titulo))
      .map((tarjeta) => {
        const tab = (tarjeta.tab || 'config') as InventarioTabValue;
        const base = modulosGrid.find((m) => m.tab === tab)
          || modulosGrid.find((m) => m.path === tarjeta.moduloPath)
          || modulosGrid[0];
        const catalogPath = tarjeta.moduloPath || base?.path || tarjeta.path;
        return {
          tab,
          title: tarjeta.titulo,
          description: tarjeta.descripcion,
          path: tarjeta.path,
          pathSegment: base?.pathSegment || '',
          icon: base?.icon || Boxes,
          catalogPath,
          tarjetaId: tarjeta.id,
          rutaId: tarjeta.rutaId ?? null,
          tenantSuperAdminId: tarjeta.tenantSuperAdminId ?? null,
          orden: tarjeta.orden,
        };
      });
  }, [modulosGrid, tarjetasDinamicas]);


  const abrirModalEditarTarjeta = useCallback((item: ConfigInventarioGridItem) => {
    if (!item.tarjetaId) {
      toast.info('Guarda autorizaciones en el modal para registrar esta tarjeta en el menu.');
      return;
    }
    setEditarTarjetaForm({
      tarjetaId: item.tarjetaId,
      titulo: item.title,
      descripcion: item.description,
      path: item.path,
      tab: item.tab,
      moduloPath: item.catalogPath,
      orden: String(item.orden ?? 0),
    });
    setEditarTarjetaOpen(true);
  }, []);


  const guardarEditarTarjeta = useCallback(async () => {
    if (!editarTarjetaForm) return;
    const titulo = editarTarjetaForm.titulo.trim();
    const path = editarTarjetaForm.path.trim();
    const moduloPath = editarTarjetaForm.moduloPath.trim();
    if (!titulo) {
      toast.error('El nombre de la tarjeta es obligatorio.');
      return;
    }
    if (!path) {
      toast.error('El path del menu es obligatorio.');
      return;
    }
    const orden = Number(editarTarjetaForm.orden);
    if (!Number.isFinite(orden)) {
      toast.error('El orden debe ser un numero valido.');
      return;
    }
    setEditarTarjetaSaving(true);
    setTarjetaBusyId(editarTarjetaForm.tarjetaId);
    try {
      await inventarioService.actualizarTarjetaConfig(
        editarTarjetaForm.tarjetaId,
        {
          titulo,
          descripcion: editarTarjetaForm.descripcion.trim(),
          path,
          tab: editarTarjetaForm.tab,
          moduloPath: moduloPath || null,
          orden,
        },
        tenantSuperAdminId,
      );
      toast.success('Tarjeta actualizada.');
      setEditarTarjetaOpen(false);
      setEditarTarjetaForm(null);
      await refreshPathsDesdeSeguridad();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'No se pudo actualizar la tarjeta.');
    } finally {
      setEditarTarjetaSaving(false);
      setTarjetaBusyId(null);
    }
  }, [editarTarjetaForm, refreshPathsDesdeSeguridad, tenantSuperAdminId]);


  const eliminarTarjeta = useCallback(
    async (item: ConfigInventarioGridItem) => {
      if (!item.tarjetaId) {
        toast.info('Esta tarjeta aun no esta registrada en el menu dinamico.');
        return;
      }
      if (!window.confirm(`¿Eliminar la tarjeta "${item.title}" del menu de inventario?`)) return;
      setTarjetaBusyId(item.tarjetaId);
      try {
        await inventarioService.eliminarTarjetaConfig(item.tarjetaId, tenantSuperAdminId);
        toast.success('Tarjeta eliminada.');
        await refreshPathsDesdeSeguridad();
      } catch (error) {
        toast.error(error instanceof Error ? error.message : 'No se pudo eliminar la tarjeta.');
      } finally {
        setTarjetaBusyId(null);
      }
    },
    [refreshPathsDesdeSeguridad, tenantSuperAdminId],
  );


  const metodoValuacionSeleccionado = config?.metodoValuacion ?? metodoValuacionActivo;


  const abrirParametrizarMetodo = useCallback(() => {
    setParamMetodoDraft(metodoValuacionSeleccionado);
    setParamMetodoAnioDraft(String(config?.metodoBloqueadoDesdeAnioFiscal ?? new Date().getFullYear()));
    setParamMetodoOpen(true);
  }, [config?.metodoBloqueadoDesdeAnioFiscal, metodoValuacionSeleccionado]);


  const onMetodoValuacionChange = useCallback(
    async (value: MetodoValuacion, anioFiscal?: number) => {
      const anterior = metodoValuacionSeleccionado;
      setMetodoValuacionActivo(value);
      try {
        if (actualizarMetodo) {
          await actualizarMetodo(value, anioFiscal);
        } else {
          await inventarioService.guardarMetodoValuacion(value, { anioFiscal });
          const label = metodosValuacionOpciones.find((o) => o.codigo === value)?.label ?? value;
          toast.success(`Metodo de valuacion: ${label}`);
        }
      } catch (error) {
        setMetodoValuacionActivo(anterior);
        toast.error(error instanceof Error ? error.message : 'No se pudo guardar el metodo de valuacion.');
      }
    },
    [
      actualizarMetodo,
      metodoValuacionSeleccionado,
      metodosValuacionOpciones,
      setMetodoValuacionActivo,
    ],
  );


  const abrirParametrizarMetodoConSeleccion = useCallback(
    (value: MetodoValuacion) => {
      setParamMetodoDraft(value);
      setParamMetodoAnioDraft(String(config?.metodoBloqueadoDesdeAnioFiscal ?? new Date().getFullYear()));
      setParamMetodoOpen(true);
    },
    [config?.metodoBloqueadoDesdeAnioFiscal],
  );


  const guardarParametrizacionMetodo = useCallback(async () => {
    const anioFiscal = Number(paramMetodoAnioDraft);
    if (!Number.isInteger(anioFiscal) || anioFiscal < 2000 || anioFiscal > 2100) {
      toast.error('El anio fiscal debe estar entre 2000 y 2100.');
      return;
    }
    setParamMetodoSaving(true);
    try {
      await onMetodoValuacionChange(paramMetodoDraft, anioFiscal);
      setParamMetodoOpen(false);
    } finally {
      setParamMetodoSaving(false);
    }
  }, [onMetodoValuacionChange, paramMetodoAnioDraft, paramMetodoDraft]);

  return {
    puedeEditarMetodoValuacion,
    tenantSuperAdminId,
    esDios,
    recepcionAutomatica,
    tabsCatalogo,
    abrirModalInventario,
    modulosGrid,
    refreshPathsDesdeSeguridad,
    toggleAmbitoReglaImpuesto,
    guardarConfigCompras,
    tarjetasGrid,
    abrirModalEditarTarjeta,
    guardarEditarTarjeta,
    eliminarTarjeta,
    metodoValuacionSeleccionado,
    abrirParametrizarMetodo,
    abrirParametrizarMetodoConSeleccion,
    guardarParametrizacionMetodo,
    ambitosReglaImpuestoLocal,
    ayudaComprasOpen,
    setAyudaComprasOpen,
    modalParametrizacionOpen,
    setModalParametrizacionOpen,
    modalAutorizacionOpen,
    setModalAutorizacionOpen,
    modalFocusTarjeta,
    setModalFocusTarjeta,
    tarjetaBusyId,
    editarTarjetaOpen,
    setEditarTarjetaOpen,
    editarTarjetaSaving,
    editarTarjetaForm,
    setEditarTarjetaForm,
    paramMetodoOpen,
    setParamMetodoOpen,
    paramMetodoDraft,
    setParamMetodoDraft,
    paramMetodoAnioDraft,
    setParamMetodoAnioDraft,
    paramMetodoSaving,
    pathsDesdeSeguridad,
    metodosValuacionOpciones,
    cargandoMetodosValuacion,
    errorMetodosValuacion,
    ambitosCatalogo,
    tarjetasDinamicas,
  };
}

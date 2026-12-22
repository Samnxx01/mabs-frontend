import React from 'react';
import { toast } from 'react-toastify';
import { getFuenteTrmExterna } from '@/app/services/admin/inventarioTrmConfiguracionTabService';
import inventarioService, { type InventarioTrmHistorico, type MonedaCopOption } from '@/app/services/inventarioService';
import { monedaCodigo, monedaId, toMonedaDraft, type MonedaInventarioDraft } from '@/app/presentation/pages/admin/inventario/monedaInventarioDraft';
import { DolarApiTrmResponse, DolarApiUsdCotizacionResponse, resolverFuenteApi, resolverValorApi, todayInputValue, InventarioTrmConfiguracionTabProps } from './inventarioTrmConfiguracionTabTipos';

/**
 * Estado, efectos y acciones de InventarioTrmConfiguracionTab. Las llamadas HTTP van por los servicios;
 * el componente solo pinta con lo que devuelve este hook.
 */
export function useInventarioTrmConfiguracionTab(props: InventarioTrmConfiguracionTabProps) {
  const { config, onGuardarMonedaInventario } = props;

  const [valorTrm, setValorTrm] = React.useState('4000');

  const [fechaVigencia, setFechaVigencia] = React.useState(todayInputValue());

  const [fuente, setFuente] = React.useState('MANUAL');

  const [sincronizacionActiva, setSincronizacionActiva] = React.useState(false);

  const [sincronizando, setSincronizando] = React.useState(false);

  const [guardandoTrm, setGuardandoTrm] = React.useState(false);

  const [historialTrm, setHistorialTrm] = React.useState<InventarioTrmHistorico[]>([]);

  const [historialLoading, setHistorialLoading] = React.useState(false);

  const [monedasCop, setMonedasCop] = React.useState<MonedaCopOption[]>([]);

  const [monedasLoading, setMonedasLoading] = React.useState(false);

  const [sincronizandoMonedas, setSincronizandoMonedas] = React.useState(false);

  const [ultimaActualizacion, setUltimaActualizacion] = React.useState<string | null>(null);

  const [monedaModalOpen, setMonedaModalOpen] = React.useState(false);

  const [metodosPagoModalOpen, setMetodosPagoModalOpen] = React.useState(false);

  const monedaConfig = React.useMemo(() => toMonedaDraft(config?.monedaInventario), [config?.monedaInventario]);

  const [monedaDraft, setMonedaDraft] = React.useState<MonedaInventarioDraft>(monedaConfig);

  const monedaOptions = React.useMemo(() => {
    const byId = new Map<string, MonedaCopOption>();
    monedasCop
      .filter((moneda) => moneda.activosInventory === true)
      .forEach((moneda) => {
        const id = monedaId(moneda);
        if (id) byId.set(id, moneda);
      });
    return [...byId.values()].sort((a, b) => monedaCodigo(a).localeCompare(monedaCodigo(b)));
  }, [monedasCop]);

  const monedasPorId = React.useMemo(
    () => new Map(monedaOptions.map((moneda) => [monedaId(moneda), moneda])),
    [monedaOptions]
  );


  React.useEffect(() => {
    setMonedaDraft(monedaConfig);
  }, [monedaConfig]);


  const consultas = React.useRef({ activa: true, monedas: 0, historial: 0 });
  React.useEffect(() => {
    const estado = consultas.current;
    estado.activa = true;
    return () => {
      estado.activa = false;
      estado.monedas++;
      estado.historial++;
    };
  }, []);

  const cargarMonedasCop = React.useCallback(async (): Promise<void> => {
    const turno = ++consultas.current.monedas;
    setMonedasLoading(true);
    try {
      const rows = await inventarioService.listarMonedasCop();
      if (turno === consultas.current.monedas) setMonedasCop(rows);
    } catch (error) {
      if (turno === consultas.current.monedas) toast.error(error instanceof Error ? error.message : 'No se pudieron cargar las monedas');
    } finally {
      if (turno === consultas.current.monedas) setMonedasLoading(false);
    }
  }, []);


  const sincronizarMonedasInventory = React.useCallback(async (): Promise<void> => {
    setSincronizandoMonedas(true);
    try {
      const rows = await inventarioService.sincronizarMonedasInventory();
      if (!consultas.current.activa) return;
      consultas.current.monedas++;
      setMonedasLoading(false);
      setMonedasCop(rows);
      toast.success('Monedas sincronizadas con activosInventory en false por defecto.');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'No se pudieron sincronizar las monedas');
    } finally {
      setSincronizandoMonedas(false);
    }
  }, []);


  const cargarHistorialTrm = React.useCallback(async (): Promise<void> => {
    if (!consultas.current.activa) return;
    const turno = ++consultas.current.historial;
    setHistorialLoading(true);
    try {
      const rows = await inventarioService.listarTrmHistorico();
      if (turno !== consultas.current.historial) return;
      setHistorialTrm(rows);
      const activa = rows.find((row) => row.estado === 'ACTIVA') || rows[0];
      if (activa) {
        setValorTrm(String(activa.valor));
        setFechaVigencia(activa.fechaVigencia || todayInputValue());
        setFuente(activa.fuente || 'MANUAL');
        setSincronizacionActiva(activa.sincronizacionAutomatica === true);
      }
    } catch (error) {
      if (turno === consultas.current.historial) toast.error(error instanceof Error ? error.message : 'No se pudo cargar el historial TRM');
    } finally {
      if (turno === consultas.current.historial) setHistorialLoading(false);
    }
  }, []);


  React.useEffect(() => {
    void cargarHistorialTrm();
  }, [cargarHistorialTrm]);


  React.useEffect(() => {
    void cargarMonedasCop();
  }, [cargarMonedasCop]);


  const abrirModalMoneda = (): void => {
    setMonedaDraft(monedaConfig);
    setMonedaModalOpen(true);
  };


  const guardarMonedaInventario = async (): Promise<void> => {
    const decimales = Number(monedaDraft.decimales);
    const monedaBase = monedasPorId.get(monedaDraft.monedaBaseId);
    const monedaCompra = monedasPorId.get(monedaDraft.monedaCompraId);
    if (!monedaBase || !monedaCompra) {
      toast.error('Selecciona moneda base y moneda de compra.');
      return;
    }
    if (!Number.isInteger(decimales) || decimales < 0 || decimales > 6) {
      toast.error('Los decimales deben estar entre 0 y 6.');
      return;
    }

    await onGuardarMonedaInventario({
      monedaBase: monedaCodigo(monedaBase),
      monedaBaseId: monedaId(monedaBase),
      monedaCompra: monedaCodigo(monedaCompra),
      monedaCompraId: monedaId(monedaCompra),
      simbolo: monedaDraft.simbolo,
      decimales,
      formato: monedaDraft.formato,
      convertirPorTrm: monedaDraft.convertirPorTrm,
      conversionesMoneda: monedaDraft.conversionesMoneda.map((item) => ({
        id: item.id,
        monedaOrigen: item.monedaOrigen,
        monedaDestino: item.monedaDestino,
        tasa: Number(String(item.tasa).replace(',', '.')),
        fuente: item.fuente,
        fechaVigencia: item.fechaVigencia || null,
        activo: item.activo,
      })),
    });
    setMonedaModalOpen(false);
  };


  const sincronizarTrm = async (): Promise<void> => {
    setSincronizando(true);
    try {
      const fuenteApi = resolverFuenteApi(fuente);
      const response = await getFuenteTrmExterna(fuenteApi.url);
      if (response.status < 200 || response.status >= 300) {
        throw new Error(`No se pudo consultar ${fuenteApi.label}`);
      }

      const data = response.data as DolarApiTrmResponse | DolarApiUsdCotizacionResponse;
      const valor = resolverValorApi(fuente, data);
      if (!Number.isFinite(valor) || valor <= 0) {
        throw new Error(`La respuesta de ${fuenteApi.label} no trae un valor valido`);
      }

      const fecha = data.fechaActualizacion ? new Date(data.fechaActualizacion) : new Date();
      setValorTrm(String(valor));
      setFechaVigencia(fecha.toISOString().slice(0, 10));
      setFuente(fuente);
      setUltimaActualizacion(data.fechaActualizacion || fecha.toISOString());
      toast.success(`${fuenteApi.label} sincronizada correctamente.`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'No se pudo sincronizar la TRM');
    } finally {
      setSincronizando(false);
    }
  };


  const guardarTrm = async (): Promise<void> => {
    const valor = Number(String(valorTrm).replace(',', '.'));
    const monedaBase = monedasPorId.get(monedaConfig.monedaBaseId);
    const monedaOrigen = monedasPorId.get(monedaConfig.monedaCompraId);
    const monedaBaseCodigo = monedaBase ? monedaCodigo(monedaBase) : String(config?.monedaInventario?.monedaBase || '').trim().toUpperCase();
    const monedaOrigenCodigo = monedaOrigen ? monedaCodigo(monedaOrigen) : String(config?.monedaInventario?.monedaCompra || '').trim().toUpperCase();

    if (!Number.isFinite(valor) || valor <= 0) {
      toast.error('La TRM debe ser mayor a 0.');
      return;
    }
    if (!fechaVigencia) {
      toast.error('Selecciona la fecha de vigencia.');
      return;
    }
    if (!monedaBaseCodigo || !monedaOrigenCodigo) {
      toast.error('Configura moneda base y moneda origen antes de guardar la TRM.');
      return;
    }

    setGuardandoTrm(true);
    try {
      await inventarioService.guardarTrmHistorico({
        monedaBase: monedaBaseCodigo,
        monedaOrigen: monedaOrigenCodigo,
        valor,
        fechaVigencia,
        fuente,
        sincronizacionAutomatica: sincronizacionActiva,
      });
      toast.success('TRM guardada en el historial.');
      await cargarHistorialTrm();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'No se pudo guardar la TRM');
    } finally {
      setGuardandoTrm(false);
    }
  };

  return {
    monedaConfig,
    monedaOptions,
    sincronizarMonedasInventory,
    abrirModalMoneda,
    guardarMonedaInventario,
    sincronizarTrm,
    guardarTrm,
    valorTrm,
    setValorTrm,
    fechaVigencia,
    setFechaVigencia,
    fuente,
    setFuente,
    sincronizacionActiva,
    setSincronizacionActiva,
    sincronizando,
    guardandoTrm,
    historialTrm,
    historialLoading,
    monedasLoading,
    sincronizandoMonedas,
    ultimaActualizacion,
    monedaModalOpen,
    setMonedaModalOpen,
    metodosPagoModalOpen,
    setMetodosPagoModalOpen,
    monedaDraft,
    setMonedaDraft,
  };
}

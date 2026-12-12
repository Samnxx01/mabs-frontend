import React from 'react';
import { type InventarioMotivoMovimiento, type MotivoMovimiento, type StockActualItem } from '@/app/services/inventarioService';
import { getOrdenCompraId } from '@/app/presentation/pages/admin/utils/ordenCompraIdUtils';
import { esIdTipoMovimientoValido, idTipoMovimiento, resolverIdTipoEntradaCompra } from '@/app/presentation/pages/admin/inventario/inventarioTipoMovimientoKardex';
import { MovimientoForm, movimientoFallback, noop, lineaKeyDeItem, esTrasladoBodega, esEntradaCompraTipo, comprobanteTieneKardex, InventarioMovimientosTabProps } from './inventarioMovimientosTabTipos';

/**
 * Estado, efectos y acciones de InventarioMovimientosTab. Las llamadas HTTP van por los servicios;
 * el componente solo pinta con lo que devuelve este hook.
 */
export function useInventarioMovimientosTab(props: InventarioMovimientosTabProps) {
  const { movimientoForm, setMovimientoForm, tiposMovimientoActivos, ordenesCompra, comprobantesEntrada, stockActual, onOrdenCompraLineChange, onComprobanteSalidaLineChange, onComprobanteEntradaLineChange, motivos, registrarMovimiento } = props;

  const form = movimientoForm ?? movimientoFallback;

  const updateForm = setMovimientoForm ?? noop;

  const tipos = React.useMemo(
    () => (tiposMovimientoActivos ?? []).filter(
      (tipo) => tipo.naturaleza === 'ENTRADA' && esIdTipoMovimientoValido(tipo),
    ),
    [tiposMovimientoActivos],
  );

  const ordenesDisponibles = ordenesCompra ?? [];

  const comprobantes = comprobantesEntrada ?? [];

  const saldosKardex = React.useMemo(() => stockActual ?? [], [stockActual]);

  const motivosList = motivos ?? [];

  const motivoActual = motivosList.find((m) => m.codigo === form.motivo);

  const idTipoDeMotivo = (motivo: InventarioMotivoMovimiento): string => {
    const relacion = motivo.tipoMovimientoId;
    if (typeof relacion === 'string') return relacion.trim();
    return String(
      motivo.tipoMovimientoReferenciaId
        || relacion?._id
        || relacion?.iud
        || motivo.tipoMovimiento?._id
        || motivo.tipoMovimiento?.iud
        || '',
    ).trim();
  };

  const motivoParaTipo = (tipoMovimientoId: string): string => motivosList.find(
    (motivo) => idTipoDeMotivo(motivo) === String(tipoMovimientoId || '').trim(),
  )?.codigo || '';


  const tipoSeleccionado = tipos.find(
    (t) => idTipoMovimiento(t) === String(form.tipoMovimientoConfigId || '').trim(),
  );

  const esTraslado = esTrasladoBodega(tipoSeleccionado?.codigo);

  const esEntradaCompraPorTipo = form.tipo === 'ENTRADA' && esEntradaCompraTipo(tipoSeleccionado?.codigo);

  const esEntradaCompraPorComprobante = form.tipo === 'ENTRADA' && Boolean(form.recepcionCompraId);

  const esEntradaCompra = esEntradaCompraPorTipo || esEntradaCompraPorComprobante;

  const esSalidaConComprobante = form.tipo === 'SALIDA' && !esTraslado;

  const esEntradaCompraConComprobante = esEntradaCompra;

  const requiereMotivoPersonalizado = !esTraslado && form.motivo === 'OTRO';


  const ordenSeleccionada = ordenesDisponibles.find((oc) => getOrdenCompraId(oc) === form.ordenCompraId);

  const comprobanteSeleccionado = comprobantes.find((c) => c.recepcionId === form.recepcionCompraId);

  const comprobanteConKardex = comprobanteTieneKardex(comprobanteSeleccionado);


  const lineasComprobante = (comprobanteSeleccionado?.items || []).map((item) => ({
    item,
    key: lineaKeyDeItem(item),
    disponible: Number(item.disponibleKardex || 0),
    puedeSalida: item.puedeSalida === true,
  }));


  const lineasParaSalida = lineasComprobante.filter((l) => l.puedeSalida);

  const lineaComprobanteSel = lineasComprobante.find((l) => l.key === form.recepcionLineaKey);

  const lineasParaEntrada = lineasComprobante.filter((l) =>
    String(l.item.estadoKardex || 'NO_CONFIRMADO').toUpperCase() !== 'CONFIRMADO'
  );


  const skusEnBodegaOrigen = React.useMemo(() => {
    if (!esTraslado || !form.bodega.trim()) return [];
    const bodegaNorm = form.bodega.trim();
    const map = new Map<string, StockActualItem>();
    for (const saldo of saldosKardex) {
      if (String(saldo.bodega || '').trim() !== bodegaNorm) continue;
      if (Number(saldo.cantidadDisponible || 0) <= 0) continue;
      map.set(String(saldo.sku || '').trim().toUpperCase(), saldo);
    }
    return [...map.values()];
  }, [esTraslado, form.bodega, saldosKardex]);


  const lineasOrdenCompra = (ordenSeleccionada?.items || [])
    .map((item, index) => ({
      item,
      index,
      pendiente: Math.max(0, Number(item.cantidadOrdenada || 0) - Number(item.cantidadRecibida || 0)),
    }));

  const lineasVisibles = lineasOrdenCompra.some((line) => line.pendiente > 0)
    ? lineasOrdenCompra.filter((line) => line.pendiente > 0)
    : lineasOrdenCompra;

  const totalPendienteSeleccionado = lineasOrdenCompra.reduce((acc, line) => acc + line.pendiente, 0);

  const ordenConfirmada = Boolean(
    ordenSeleccionada && ['CONFIRMADO', 'RECIBIDA_PARCIAL', 'RECIBIDA_TOTAL'].includes(ordenSeleccionada.estado),
  );

  const lineaSeleccionada = lineasOrdenCompra.find((line) => String(line.index) === form.ordenCompraItemIndex);

  const saldoKardexLinea = lineaSeleccionada
    ? saldosKardex.find((saldo) =>
      String(saldo.sku || '').trim().toUpperCase() === String(lineaSeleccionada.item.sku || '').trim().toUpperCase() &&
      String(saldo.bodega || '').trim() === String(lineaSeleccionada.item.bodega || '').trim()
    )
    : null;


  const handleRegistrar = registrarMovimiento ?? (async () => undefined);


  const limpiarVinculosCompra = (): Partial<MovimientoForm> => ({
    ordenCompraId: '',
    ordenCompraItemIndex: '',
    recepcionCompraId: '',
    recepcionLineaKey: '',
  });


  React.useEffect(() => {
    if (!esEntradaCompra || !form.ordenCompraId) return;
    if (!ordenSeleccionada || lineasVisibles.length === 0) return;
    const lineaActualTienePendiente = lineasVisibles.some((line) => String(line.index) === form.ordenCompraItemIndex);
    if (!lineaActualTienePendiente) {
      onOrdenCompraLineChange?.(getOrdenCompraId(ordenSeleccionada), String(lineasVisibles[0].index));
    }
  }, [
    esEntradaCompra,
    form.ordenCompraId,
    form.ordenCompraItemIndex,
    lineasVisibles,
    onOrdenCompraLineChange,
    ordenSeleccionada,
  ]);


  React.useEffect(() => {
    if (!esSalidaConComprobante || !form.recepcionCompraId) return;
    if (!comprobanteSeleccionado || lineasParaSalida.length === 0) return;
    const lineaValida = lineasParaSalida.some((l) => l.key === form.recepcionLineaKey);
    if (!lineaValida) {
      onComprobanteSalidaLineChange?.(comprobanteSeleccionado.recepcionId, lineasParaSalida[0].key);
    }
  }, [
    comprobanteSeleccionado,
    esSalidaConComprobante,
    form.recepcionCompraId,
    form.recepcionLineaKey,
    lineasParaSalida,
    onComprobanteSalidaLineChange,
  ]);


  React.useEffect(() => {
    if (!esEntradaCompraConComprobante || !form.recepcionCompraId) return;
    if (!comprobanteSeleccionado || lineasParaEntrada.length === 0) return;
    const lineaValida = lineasParaEntrada.some((l) => l.key === form.recepcionLineaKey);
    if (!lineaValida) {
      onComprobanteEntradaLineChange?.(comprobanteSeleccionado.recepcionId, lineasParaEntrada[0].key);
    }
  }, [
    comprobanteSeleccionado,
    esEntradaCompraConComprobante,
    form.recepcionCompraId,
    form.recepcionLineaKey,
    lineasParaEntrada,
    onComprobanteEntradaLineChange,
  ]);


  React.useEffect(() => {
    if (!esEntradaCompraPorComprobante || esEntradaCompraPorTipo) return;
    const tipoEntradaCompraId = resolverIdTipoEntradaCompra(tipos);
    if (!tipoEntradaCompraId) return;
    updateForm((prev) => (
      String(prev.tipoMovimientoConfigId ?? '').trim() === tipoEntradaCompraId
        ? prev
        : { ...prev, tipoMovimientoConfigId: tipoEntradaCompraId }
    ));
  }, [
    esEntradaCompraPorComprobante,
    esEntradaCompraPorTipo,
    form.tipoMovimientoConfigId,
    tipos,
    updateForm,
  ]);

  /** Al cambiar el tipo se limpian vínculos de compra y datos de la línea; el traslado fija su documento. */
  const seleccionarTipo = (value: string): void => {
    const selected = tipos.find((tipo) => idTipoMovimiento(tipo) === value);
    const traslado = esTrasladoBodega(selected?.codigo);
    updateForm((prev) => ({
      ...prev,
      tipoMovimientoConfigId: value,
      tipo: selected?.naturaleza === 'ENTRADA' ? 'ENTRADA' : prev.tipo,
      ...limpiarVinculosCompra(),
      sku: '',
      bodega: '',
      bodegaDestino: '',
      cantidad: '',
      costoUnitario: '',
      documentoTipo: traslado ? 'TRASLADO_BODEGA' : prev.documentoTipo,
      documentoNumero: traslado ? '' : prev.documentoNumero,
      motivo: traslado ? '' : motivoParaTipo(value),
      motivoPersonalizado: '',
    }));
  };

  /** Elige el comprobante de entrada y preselecciona su primera línea sin kardex confirmado. */
  const seleccionarComprobanteEntrada = (value: string): void => {
    const comp = comprobantes.find((c) => c.recepcionId === value);
    const first = comp?.items?.find((item) =>
      String(item.estadoKardex || 'NO_CONFIRMADO').toUpperCase() !== 'CONFIRMADO'
    );
    onComprobanteEntradaLineChange?.(value, first ? lineaKeyDeItem(first) : '');
  };

  /** Elige el comprobante para la salida y preselecciona su primera línea con stock. */
  const seleccionarComprobanteSalida = (value: string): void => {
    const comp = comprobantes.find((c) => c.recepcionId === value);
    const firstSalida = comp?.items?.find((i) => i.puedeSalida);
    onComprobanteSalidaLineChange?.(value, firstSalida ? lineaKeyDeItem(firstSalida) : '');
  };

  /** En traslados, el SKU elegido propone la cantidad disponible y su costo promedio. */
  const seleccionarSkuTraslado = (value: string): void => {
    const saldo = skusEnBodegaOrigen.find((s) => String(s.sku).toUpperCase() === value.toUpperCase());
    updateForm((prev) => ({
      ...prev,
      sku: value,
      cantidad: saldo ? String(saldo.cantidadDisponible) : '',
      costoUnitario: saldo ? String(saldo.costoPromedioUnitario || 0) : '',
    }));
  };

  /** La causal elegida determina el tipo de movimiento relacionado y su naturaleza. */
  const seleccionarMotivo = (value: string): void => {
    const causal = motivosList.find((motivo) => motivo.codigo === value);
    const tipoRelacionadoId = causal ? idTipoDeMotivo(causal) : '';
    const tipoRelacionado = tipos.find((tipo) => idTipoMovimiento(tipo) === tipoRelacionadoId);
    updateForm((prev) => ({
      ...prev,
      motivo: value as MotivoMovimiento,
      tipoMovimientoConfigId: tipoRelacionadoId || prev.tipoMovimientoConfigId,
      tipo: tipoRelacionado?.naturaleza === 'SALIDA' ? 'SALIDA' : 'ENTRADA',
      motivoPersonalizado: value === 'OTRO' ? prev.motivoPersonalizado : '',
    }));
  };

  // Los selectores no admiten valores vacíos.
  const conTexto = (valor: unknown): boolean => String(valor || '').trim().length > 0;
  const comprobantesSeleccionables = comprobantes.filter((comp) => conTexto(comp.recepcionId));
  const skusSeleccionables = skusEnBodegaOrigen.filter((saldo) => conTexto(saldo.sku));
  const lineasEntradaSeleccionables = lineasParaEntrada.filter(({ key }) => conTexto(key));
  const lineasSalidaSeleccionables = lineasParaSalida.filter(({ key }) => conTexto(key));
  const motivosSeleccionables = motivosList.filter((motivo) => conTexto(motivo.codigo));

  return {
    seleccionarTipo,
    seleccionarComprobanteEntrada,
    seleccionarComprobanteSalida,
    seleccionarSkuTraslado,
    seleccionarMotivo,
    comprobantesSeleccionables,
    skusSeleccionables,
    lineasEntradaSeleccionables,
    lineasSalidaSeleccionables,
    motivosSeleccionables,
    form,
    updateForm,
    tipos,
    comprobantes,
    motivosList,
    motivoActual,
    esTraslado,
    esEntradaCompra,
    esSalidaConComprobante,
    esEntradaCompraConComprobante,
    requiereMotivoPersonalizado,
    ordenSeleccionada,
    comprobanteConKardex,
    lineasParaSalida,
    lineaComprobanteSel,
    lineasParaEntrada,
    lineasVisibles,
    totalPendienteSeleccionado,
    ordenConfirmada,
    saldoKardexLinea,
    handleRegistrar,
  };
}

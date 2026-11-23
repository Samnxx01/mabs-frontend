import React from 'react';
import { type ComprobanteEntradaAjuste, type InventarioMotivoMovimiento, type InventarioOrdenCompra, type InventarioTipoMovimiento, type MotivoMovimiento, type StockActualItem } from '@/app/services/inventarioService';
import { esCodigoEntradaCompra } from '@/app/presentation/pages/admin/inventario/inventarioTipoMovimientoKardex';

/** Tipos, constantes y utilidades de InventarioMovimientosTab, separados del componente y de su hook. */
export type MovimientoForm = {
  tipoMovimientoConfigId: string;
  tipo: 'ENTRADA' | 'SALIDA';
  ordenCompraId: string;
  ordenCompraItemIndex: string;
  recepcionCompraId: string;
  recepcionLineaKey: string;
  sku: string;
  bodega: string;
  bodegaDestino: string;
  cantidad: string;
  costoUnitario: string;
  motivo: MotivoMovimiento;
  motivoPersonalizado: string;
  documentoTipo: string;
  documentoNumero: string;
};


export type InventarioMovimientosTabProps = {
  movimientoForm?: MovimientoForm;
  setMovimientoForm?: React.Dispatch<React.SetStateAction<MovimientoForm>>;
  tiposMovimientoActivos?: InventarioTipoMovimiento[];
  ordenesCompra?: InventarioOrdenCompra[];
  comprobantesEntrada?: ComprobanteEntradaAjuste[];
  stockActual?: StockActualItem[];
  onOrdenCompraLineChange?: (ordenCompraId: string, itemIndex: string) => void;
  onComprobanteSalidaLineChange?: (recepcionCompraId: string, lineaKey: string) => void;
  onComprobanteEntradaLineChange?: (recepcionCompraId: string, lineaKey: string) => void;
  onVerComprobante?: (recepcionId: string) => void;
  onVerReporteKardex?: (recepcionId: string) => void;
  onRecargarComprobantes?: () => Promise<void>;
  motivos?: InventarioMotivoMovimiento[];
  saving?: boolean;
  renderSkuSelect?: (value: string, onChange: (value: string) => void, options?: { bodegaFiltro?: string }) => React.ReactElement;
  renderBodegaSelect?: (value: string, onChange: (value: string) => void) => React.ReactElement;
  abrirModalTiposMovimiento?: () => void;
  abrirModalCausalesMotivo?: () => void;
  abrirModalEstadosMovimiento?: () => void;
  abrirModalKardexControlDuplicado?: () => void;
  abrirAyudaKardexControlDuplicado?: () => void;
  kardexOmitirControlDuplicado?: boolean;
  abrirModalSkuCatalogo?: () => void;
  abrirModalSku?: () => void;
  registrarMovimiento?: () => Promise<void>;
};


export const movimientoFallback: MovimientoForm = {
  tipoMovimientoConfigId: '',
  tipo: 'ENTRADA',
  ordenCompraId: '',
  ordenCompraItemIndex: '',
  recepcionCompraId: '',
  recepcionLineaKey: '',
  sku: '',
  bodega: '',
  bodegaDestino: '',
  cantidad: '',
  costoUnitario: '',
  motivo: '',
  motivoPersonalizado: '',
  documentoTipo: '',
  documentoNumero: '',
};


export const noop = (): void => {};


export const formatQty = (value: number): string =>
  new Intl.NumberFormat('es-CO', { maximumFractionDigits: 2 }).format(value);


export const lineaKeyDeItem = (item: { lineaKey?: string; sku: string; bodega: string }): string =>
  item.lineaKey || `${item.sku}::${item.bodega}`;


export const esTrasladoBodega = (codigo?: string): boolean =>
  String(codigo || '').trim().toUpperCase() === 'TRASLADO_BODEGA';


export const esEntradaCompraTipo = (codigo?: string): boolean => esCodigoEntradaCompra(codigo);


export const etiquetaComprobanteMovimiento = (comp: ComprobanteEntradaAjuste): string => {
  const estado = String(comp.estado || 'APROBADA').trim().toUpperCase();
  const pendienteKardex = (comp.items || []).some(
    (item) => String(item.estadoKardex || 'NO_CONFIRMADO').toUpperCase() !== 'CONFIRMADO',
  );
  const estadoLabel = estado === 'PENDIENTE_APROBACION' ? 'Pendiente confirmación' : 'Confirmado';
  const kardexLabel = pendienteKardex ? 'Pendiente kardex' : 'Kardex generado';
  return `${estadoLabel} | ${kardexLabel}`;
};


export const comprobanteTieneKardex = (comp?: ComprobanteEntradaAjuste | null): boolean =>
  Boolean(comp?.items?.some((item) => String(item.estadoKardex || '').toUpperCase() === 'CONFIRMADO'));

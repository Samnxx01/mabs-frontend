import { DOLARAPI_BASE_URL } from '@/app/config/integracionesExternas';
import { type InventarioConfig, type MonedaInventarioConfig } from '@/app/services/inventarioService';

/** Tipos, constantes y utilidades de InventarioTrmConfiguracionTab, separados del componente y de su hook. */
export const TRM_API_URL = `${DOLARAPI_BASE_URL}/v1/trm`;

export const USD_COTIZACION_API_URL = `${DOLARAPI_BASE_URL}/v1/cotizaciones/usd`;

export type DolarApiTrmResponse = {
  unidad?: string;
  nombre?: string;
  valor?: number;
  fechaActualizacion?: string;
};


export type DolarApiUsdCotizacionResponse = {
  moneda?: string;
  nombre?: string;
  compra?: number;
  venta?: number;
  ultimoCierre?: number;
  fechaActualizacion?: string;
};


export type InventarioTrmConfiguracionTabProps = {
  config: InventarioConfig | null;
  saving: boolean;
  onGuardarMonedaInventario: (payload: MonedaInventarioConfig) => Promise<void>;
};


export const resolverFuenteApi = (fuenteSeleccionada: string): { url: string; label: string } => {
  if (fuenteSeleccionada === 'DOLAR_API_COTIZACION_USD') {
    return { url: USD_COTIZACION_API_URL, label: 'DolarApi Cotizacion USD' };
  }
  return { url: TRM_API_URL, label: 'DolarApi TRM' };
};


export const resolverValorApi = (fuenteSeleccionada: string, data: DolarApiTrmResponse | DolarApiUsdCotizacionResponse): number => {
  if (fuenteSeleccionada === 'DOLAR_API_COTIZACION_USD') {
    const cotizacion = data as DolarApiUsdCotizacionResponse;
    return Number(cotizacion.venta ?? cotizacion.ultimoCierre ?? cotizacion.compra);
  }
  return Number((data as DolarApiTrmResponse).valor);
};


export const todayInputValue = (): string => new Date().toISOString().slice(0, 10);


export const formatTrmValue = (value: number): string =>
  Number(value || 0).toLocaleString('es-CO', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

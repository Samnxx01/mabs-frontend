import { apiFetch } from '@/app/services/api';
export type EnlaceVentaConfig = { tipoPago: string; vigenciaAtribucionId: string; tipoProducto: string; metodoPago: string; metodosPago: string[]; monedaId: string; reglaContable: string; rolesCorporativosIds: string[] };
export type CatalogosEnlaceVenta = Record<'tiposPago' | 'vigencias' | 'tiposProducto' | 'metodosPago' | 'monedas' | 'reglasContables' | 'rolesCorporativos', { valor: string; nombre: string }[]>;
const URL = (import.meta.env.VITE_API_BASE_URL ?? '/api') + '/referido/parametrizacion/enlace-ventas';
export function normalizarMetodosEnlaceVenta(config: Partial<EnlaceVentaConfig>): string[] {
  return Array.isArray(config.metodosPago) ? [...new Set(config.metodosPago)] : config.metodoPago ? [config.metodoPago] : [];
}
export const consultarEnlaceVentaConfig = async (): Promise<{ configuracion: EnlaceVentaConfig | null; catalogos: CatalogosEnlaceVenta }> => {
  const data = await apiFetch(URL);
  return { ...data, configuracion: data.configuracion ? {
    ...data.configuracion, metodosPago: normalizarMetodosEnlaceVenta(data.configuracion),
  } : null };
};
export const guardarEnlaceVentaConfig = (body: EnlaceVentaConfig) => apiFetch(URL, { method: 'PUT', body });

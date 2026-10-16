import { apiFetch } from '@/app/services/api';
export type EnlaceVentaConfig = { tipoPago: string; vigenciaAtribucionId: string; tipoProducto: string; metodoPago: string; monedaId: string; reglaContable: string };
export type CatalogosEnlaceVenta = Record<'tiposPago' | 'vigencias' | 'tiposProducto' | 'metodosPago' | 'monedas' | 'reglasContables', { valor: string; nombre: string }[]>;
const URL = (import.meta.env.VITE_API_BASE_URL ?? '/api') + '/referido/parametrizacion/enlace-ventas';
export const consultarEnlaceVentaConfig = async (): Promise<{ configuracion: EnlaceVentaConfig | null; catalogos: CatalogosEnlaceVenta }> => apiFetch(URL);
export const guardarEnlaceVentaConfig = (body: EnlaceVentaConfig) => apiFetch(URL, { method: 'PUT', body });

import { apiFetch } from './api';

export type CanalCompras = 'TODOS' | 'EN_LINEA' | 'CAJA';
export type OrdenCompras = 'TOTAL' | 'COMPRAS' | 'UNIDADES' | 'RECIENTE';
/** `canal` y `orden` vacíos piden el predeterminado del catálogo. */
export type FiltrosCompras = { desde: string; hasta: string; canal: CanalCompras | ''; orden: OrdenCompras | ''; q: string };
export type OpcionCatalogo<T extends string> = { codigo: T; nombre: string };
export type ProductoComprado = { nombre: string; sku: string; unidades: number; compras: number; valor: number };
export type FacturaCliente = {
  numero: string; venta: string; estadoVenta: string; fecha: string; canal: Exclude<CanalCompras, 'TODOS'>; total: number; medioPago: string; estadoPago: string;
  transaccion: string; referencia: string; comprobante: { facturaId: string; transactionId: string; nombreArchivo: string } | null;
};
export type ClienteCompras = {
  posicion: number; nombre: string; tipoDocumento: string; documento: string; email: string; telefono: string; ciudad: string; compras: number; total: number;
  ticketPromedio: number; unidades: number; ultimaCompra: string; canales: Exclude<CanalCompras, 'TODOS'>[];
  productosDistintos: number; productosRepetidos: number; productos: ProductoComprado[];
  facturas: FacturaCliente[];
};
export type ReporteCompras = {
  filtros: { canal: CanalCompras; orden: OrdenCompras };
  canales: OpcionCatalogo<CanalCompras>[]; ordenes: OpcionCatalogo<OrdenCompras>[];
  resumen: { clientes: number; compras: number; total: number; ticketPromedio: number;
    sinIdentificar: { compras: number; total: number }; sinDetalle: number };
  clientes: ClienteCompras[]; page: number; paginas: number;
};

const URL = '/api/carrito/admin/compras-por-cliente';
const consulta = (filtros: FiltrosCompras, page?: number) => new URLSearchParams(
  Object.entries({ ...filtros, page: page ? String(page) : '' }).filter(([, valor]) => valor) as [string, string][],
).toString();

export const consultarComprasPorCliente = async (filtros: FiltrosCompras, page: number): Promise<ReporteCompras> =>
  apiFetch(`${URL}?${consulta(filtros, page)}`, { method: 'GET', cache: 'no-store' });

/** Libro de Excel con todos los clientes del filtro, no solo la página visible. */
export const descargarComprasPorCliente = async (filtros: FiltrosCompras): Promise<Blob> => {
  const respuesta = await apiFetch(`${URL}/exportar?${consulta(filtros)}`, { method: 'GET', responseType: 'raw' });
  if (!(respuesta instanceof Response)) throw new Error('No se pudo descargar el reporte.');
  if (!respuesta.ok) {
    const error = await respuesta.json().catch(() => null);
    throw new Error(error?.msg || 'No se pudo descargar el reporte.');
  }
  return respuesta.blob();
};

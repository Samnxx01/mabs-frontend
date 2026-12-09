import { apiFetch } from './api';

export type EstadoSucursal = 'ACTIVO' | 'INACTIVO';

export interface ContenidoSucursal {
  nombre: string;
  direccion: string;
  ciudad: string;
  departamento: string;
  telefono: string;
  responsable: string;
  /** Ids de las bodegas relacionadas. */
  bodegas: string[];
  estado: EstadoSucursal;
  vigenciaDesde: string | null;
  vigenciaHasta: string | null;
  motivoCambio: string;
}

export interface Sucursal extends Omit<ContenidoSucursal, 'bodegas'> {
  bodegas?: Array<{ bodegaId: string; nombre: string }>;
  _id: string;
  codigo: string;
  version: number;
  /** Número de la versión que rige ahora; null si ninguna. */
  versionVigente?: number | null;
  /** Activa y dentro de vigencia en este momento. */
  operativa?: boolean;
  creadoPorCorreo?: string;
  createdAt: string;
  hash: string;
}

export interface PuntoVentaSucursal {
  id: string;
  nombre: string;
  sucursalCodigo: string | null;
  turnoAbierto: boolean;
  bodegaId: string;
  bodega: string | null;
}

export interface PanelSucursales {
  sucursales: Sucursal[];
  bodegas: Array<{ id: string; nombre: string }>;
  puntosVenta: PuntoVentaSucursal[];
}

const BASE = '/api/sucursales';
const leer = async <T>(ruta: string): Promise<T> => (await apiFetch(`${BASE}${ruta}`, { method: 'GET' }))?.data as T;
const enviar = async <T>(ruta: string, body: unknown): Promise<T> => (await apiFetch(`${BASE}${ruta}`, { method: 'POST', body: body as Record<string, unknown> }))?.data as T;
const enRuta = (valor: string) => encodeURIComponent(valor);

/** Sucursales del tenant (no son bodegas). Propaga los errores del cliente HTTP (400, 401, 403, 404, 409, 500 y red). */
export const sucursalesService = {
  panel: async (): Promise<PanelSucursales> => (await leer<PanelSucursales>('')) ?? { sucursales: [], bodegas: [], puntosVenta: [] },
  historial: async (codigo: string) => (await leer<Sucursal[]>(`/${enRuta(codigo)}/historial`)) ?? [],
  crear: (codigo: string, contenido: ContenidoSucursal) => enviar<Sucursal>('', { codigo, ...contenido }),
  versionar: (codigo: string, versionBase: number, contenido: ContenidoSucursal) =>
    enviar<Sucursal>(`/${enRuta(codigo)}/versiones`, { versionBase, ...contenido }),
  cambiarEstado: (codigo: string, versionBase: number, estado: EstadoSucursal, motivoCambio: string) =>
    enviar<Sucursal>(`/${enRuta(codigo)}/estado`, { versionBase, estado, motivoCambio }),
  asignarPuntoVenta: (cajaId: string, sucursalCodigo: string | null, motivoCambio: string) =>
    enviar<unknown>(`/puntos-venta/${enRuta(cajaId)}`, { sucursalCodigo, motivoCambio }),
};

export default sucursalesService;

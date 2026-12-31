import { apiFetch } from './api';
import { cabeceraTenantObjetivoCajas } from './cajasTenantObjetivo';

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

/** Departamento del catálogo geográfico parametrizado, con los nombres de sus municipios. */
export interface DepartamentoUbicacion {
  nombre: string;
  ciudades: string[];
}

/** Fila cruda del catálogo geográfico: el backend usa varias grafías del nombre. */
type DepartamentoCatalogoCrudo = {
  departamentoId?: string | number;
  nombre_Departamento?: string;
  nombre_departamento?: string;
  ciudades?: Array<{ nombre_ciudad?: string }>;
};

/**
 * Adapta el catálogo geográfico al formulario de sucursal: solo nombres, ordenados y sin vacíos.
 * EN: Maps the geographic catalog to department/city names for the branch form.
 */
export const adaptarUbicaciones = (departamentos: unknown): DepartamentoUbicacion[] =>
  (Array.isArray(departamentos) ? (departamentos as DepartamentoCatalogoCrudo[]) : [])
    .map((d) => ({
      nombre: String(d.nombre_Departamento ?? d.nombre_departamento ?? '').trim(),
      ciudades: (d.ciudades ?? [])
        .map((c) => String(c.nombre_ciudad ?? '').trim())
        .filter(Boolean)
        .sort((a, b) => a.localeCompare(b, 'es')),
    }))
    .filter((d) => d.nombre)
    .sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));

const BASE = '/api/sucursales';
const leer = async <T>(ruta: string): Promise<T> => (await apiFetch(`${BASE}${ruta}`, { method: 'GET', headers: cabeceraTenantObjetivoCajas() }))?.data as T;
const enviar = async <T>(ruta: string, body: unknown): Promise<T> => (await apiFetch(`${BASE}${ruta}`, { method: 'POST', body: body as Record<string, unknown>, headers: cabeceraTenantObjetivoCajas() }))?.data as T;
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
  /**
   * Catálogo de departamentos y municipios ya parametrizado (el mismo endpoint que usan las bodegas).
   * EN: Parameterized departments/cities catalog, same endpoint used by warehouses.
   */
  ubicaciones: async (): Promise<DepartamentoUbicacion[]> => {
    const res = await apiFetch('/api/perfil/seguridad/listar/paises/departamentos/ciudades?paisId=1', { method: 'GET' });
    return adaptarUbicaciones(res?.departamentos);
  },
};

export default sucursalesService;

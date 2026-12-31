import { apiFetch } from './api';
import { cabeceraTenantObjetivoCajas } from './cajasTenantObjetivo';

export type TipoCampoRegla = 'booleano' | 'dinero' | 'numero' | 'opcion' | 'multiopcion' | 'roles';
export interface OpcionRegla { codigo: string; etiqueta: string }
export interface CampoRegla { codigo: string; tipo: TipoCampoRegla; etiqueta: string; ayuda?: string; opciones?: OpcionRegla[] }
export interface SeccionReglas { codigo: string; etiqueta: string; campos: CampoRegla[] }
export type ValorRegla = boolean | number | string | string[] | null;
export type ReglasCaja = Record<string, Record<string, ValorRegla>>;

export interface CatalogoCaja { secciones: SeccionReglas[]; operaciones: OpcionRegla[]; defecto: ReglasCaja }

export interface ElementoAlcance { id: string; nombre: string }
export interface OpcionesCaja {
  sucursales: ElementoAlcance[];
  puntosVenta: ElementoAlcance[];
  usuarios: ElementoAlcance[];
  roles: string[];
}

export interface AlcanceCaja { sucursales: string[]; puntosVenta: string[]; roles: string[]; usuarios: string[] }

export interface ContenidoPoliticaCaja {
  nombre: string;
  descripcion: string;
  estado: 'ACTIVO' | 'INACTIVO';
  vigenciaDesde: string | null;
  vigenciaHasta: string | null;
  prioridad: number;
  alcance: AlcanceCaja;
  reglas: ReglasCaja;
  motivoCambio: string;
}

export interface PoliticaCaja extends ContenidoPoliticaCaja {
  _id: string;
  codigo: string;
  version: number;
  /** Número de la versión que rige ahora; null si ninguna. */
  versionVigente?: number | null;
  creadoPorCorreo?: string;
  createdAt: string;
  hash: string;
}

export interface AutorizacionCaja {
  _id: string;
  operacion: string;
  cajaId: string;
  cajeroId: string;
  montoMaximo: number | null;
  motivo: string;
  venceEn: string;
  consumidaEn: string | null;
  createdAt: string;
}

export interface NuevaAutorizacionCaja {
  operacion: string;
  cajaId: string;
  cajeroId: string;
  montoMaximo: number | null;
  motivo: string;
}

export interface SimulacionCaja {
  cajaId: string;
  operacion: string;
  usuarioId?: string;
  rol?: string;
  datos: Record<string, unknown>;
}

export interface ResultadoSimulacion {
  politica: { codigo: string; version: number; nombre: string } | null;
  permitida: boolean;
  bloqueos: string[];
  requiereSupervisor: string[];
}

const BASE = '/api/cajas';
const leer = async <T>(ruta: string): Promise<T> => (await apiFetch(`${BASE}${ruta}`, { method: 'GET', headers: cabeceraTenantObjetivoCajas() }))?.data as T;
const enviar = async <T>(ruta: string, body: unknown): Promise<T> => (await apiFetch(`${BASE}${ruta}`, { method: 'POST', body: body as Record<string, unknown>, headers: cabeceraTenantObjetivoCajas() }))?.data as T;
const enRuta = (codigo: string) => encodeURIComponent(codigo);

/** Parametrización de cajas y cajeras. Propaga los errores del cliente HTTP (400, 401, 403, 404, 409, 500 y red). */
export const cajasParametrizacionService = {
  catalogo: () => leer<CatalogoCaja>('/politicas/catalogo'),
  opciones: () => leer<OpcionesCaja>('/politicas/opciones'),
  listar: async () => (await leer<PoliticaCaja[]>('/politicas')) ?? [],
  historial: async (codigo: string) => (await leer<PoliticaCaja[]>(`/politicas/${enRuta(codigo)}/historial`)) ?? [],
  crear: (codigo: string, contenido: ContenidoPoliticaCaja) => enviar<PoliticaCaja>('/politicas', { codigo, ...contenido }),
  versionar: (codigo: string, versionBase: number, contenido: ContenidoPoliticaCaja) =>
    enviar<PoliticaCaja>(`/politicas/${enRuta(codigo)}/versiones`, { versionBase, ...contenido }),
  cambiarEstado: (codigo: string, versionBase: number, estado: 'ACTIVO' | 'INACTIVO', motivoCambio: string) =>
    enviar<PoliticaCaja>(`/politicas/${enRuta(codigo)}/estado`, { versionBase, estado, motivoCambio }),
  simular: (simulacion: SimulacionCaja) => enviar<ResultadoSimulacion>('/politicas/simular', simulacion),
  autorizaciones: async () => (await leer<AutorizacionCaja[]>('/autorizaciones')) ?? [],
  autorizar: (datos: NuevaAutorizacionCaja) => enviar<AutorizacionCaja>('/autorizaciones', datos),
};

export default cajasParametrizacionService;

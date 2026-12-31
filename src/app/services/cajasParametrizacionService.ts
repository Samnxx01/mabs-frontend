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

/** Estado del PIN personal de un supervisor; el servidor nunca devuelve el PIN. */
export interface EstadoPinSupervisor {
  configurado: boolean;
  modo: 'ALEATORIO' | 'PERSONALIZADO' | null;
  actualizadoEn: string | null;
  ultimoUsoEn: string | null;
  usos: number;
  bloqueadoHasta: string | null;
}
export type ModoPinSupervisor = 'ALEATORIO' | 'PERSONALIZADO';
/** Supervisor del alcance de las políticas (roles de «Roles que pueden autorizar»). `propio`: el usuario autenticado. */
export interface SupervisorCaja { id: string; nombre: string; roles: string[]; politicas: string[]; propio: boolean; pin: EstadoPinSupervisor }
/** Política con su alcance y los roles que autorizan. */
export interface PoliticaSupervisores { codigo: string; nombre: string; rige: boolean; alcance: Partial<AlcanceCaja>; rolesSupervisores: string[] }
export interface PanelSupervisores { politicas: PoliticaSupervisores[]; supervisores: SupervisorCaja[]; puedoCrearPin: boolean }
/** Resultado de crear el PIN propio: `pinGenerado` solo llega en ALEATORIO, y solo esta vez. */
/** Solicitud remota vista por el supervisor (sin token ni datos de pago). */
export interface DetalleAutorizacionRemota {
  estado: 'PENDIENTE' | 'APROBADA' | 'RECHAZADA' | 'CANCELADA' | 'VENCIDA';
  operacion: string;
  operacionEtiqueta: string;
  monto: number;
  venceEn: string;
  solicitadaEn: string | null;
  caja: { codigo: string; nombre: string; sucursalCodigo: string | null };
  cajera: string;
  politica: string | null;
  tengoPin: boolean;
}

export interface PinSupervisorGuardado { pin: EstadoPinSupervisor; pinGenerado: string | null }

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
  supervisores: (politica?: string) => leer<PanelSupervisores>(`/supervisores${politica ? `?politica=${enRuta(politica)}` : ''}`),
  /** Crea o cambia el PIN del usuario autenticado; exige su contraseña de inicio de sesión. */
  configurarMiPin: (modo: ModoPinSupervisor, contrasena: string, pin?: string) =>
    enviar<PinSupervisorGuardado>('/supervisores/mi-pin', modo === 'PERSONALIZADO' ? { modo, pin, contrasena } : { modo, contrasena }),
  restablecerPin: (usuarioId: string) => enviar<EstadoPinSupervisor>(`/supervisores/${enRuta(usuarioId)}/restablecer-pin`, {}),
};

/**
 * Link de autorización remota: el token de la URL identifica la solicitud y la empresa, por eso estas llamadas no
 * envían la cabecera de empresa objetivo. El backend valida la sesión del supervisor, su rol y su PIN.
 */
const rutaRemota = (token: string) => `${BASE}/autorizacion-remota/${encodeURIComponent(token)}`;
export const autorizacionRemotaService = {
  ver: async (token: string) => (await apiFetch(rutaRemota(token), { method: 'GET' }))?.data as DetalleAutorizacionRemota,
  aprobar: async (token: string, pin: string) => (await apiFetch(`${rutaRemota(token)}/aprobar`, { method: 'POST', body: { pin } }))?.data as { estado: string },
  rechazar: async (token: string, motivo: string) => (await apiFetch(`${rutaRemota(token)}/rechazar`, { method: 'POST', body: { motivo } }))?.data as { estado: string },
};

export default cajasParametrizacionService;

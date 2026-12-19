import { apiFetch } from './api';
export type ReglaBeneficioPipelineA = {
  /** Id del registro de `catologoPipeline` relacionado con la regla. */
  codigo: string;
  nombre: string; activo: boolean; meta: number;
  /** Id del nivel de `nvlreves` que define quién es el referidor directo. */
  alcance: string;
  /** Códigos del catálogo de condiciones; el referido debe cumplirlas todas. */
  condiciones: string[];
  /** Códigos del catálogo de efectos activados. */
  efectos: string[]; duracionHoras: number;
  /** Veces que se puede volver a otorgar con el efecto de repetir; null = sin límite. */
  maxRenovaciones: number | null;
  /** Pesos vendidos por el enlace que hay que superar con el efecto de ventas; null sin ese efecto. */
  montoMinimoVentas: number | null;
  /** Desde cuándo cuenta la regla guardada; lo entrega el backend y no se edita. */
  conteoDesde?: string;
};
export type CatalogosBeneficioPipelineA = {
  pipelines: { id: string; nombre: string; label: string }[];
  condiciones: { codigo: string; label: string; descripcion: string }[];
  /** `pipeline` es el nombre del pipeline donde se parametriza el efecto. */
  efectos: { codigo: string; label: string; descripcion: string; pipeline: string }[];
  niveles: { id: string; nombre: string; generacion: number }[];
};
const URL = '/api/membresia/seguridad/parametrizacion/beneficio';
export const consultarBeneficioPipelineA = async (): Promise<{ regla: ReglaBeneficioPipelineA | null; catalogos: CatalogosBeneficioPipelineA }> =>
  apiFetch(URL, { method: 'GET', cache: 'no-store' });
export const guardarBeneficioPipelineA = (body: ReglaBeneficioPipelineA) => apiFetch(URL, { method: 'PUT', body });
export type PerfilLecturaBeneficio = { tipo: string; nombre: string };
/** Aviso sobre el máximo de renovaciones; el backend no lo envía cuando es sin límite. */
export type AlertaRenovacion = 'CUMPLE' | 'ULTIMA_RENOVACION' | 'CERCA_DEL_LIMITE' | 'LIMITE_ALCANZADO';
export type FilaLecturaBeneficio = {
  usuarioId: string; correo: string; perfiles: PerfilLecturaBeneficio[]; elegible: boolean; motivo: string | null;
  conteo: number | null; meta: number | null; recibidos: number | null; repetible: boolean; maxRenovaciones: number | null; alerta: AlertaRenovacion | null; vendido: number | null; montoMinimo: number | null; referidos: { correo: string; perfiles: PerfilLecturaBeneficio[] }[];
};
export type LecturaBeneficio = { total: number; pagina: number; paginas: number; revisados: number; filas: FilaLecturaBeneficio[] };
/** Solo lectura: quién cumpliría el beneficio en esta página de usuarios con membresía caducada. */
export const consultarExistentesBeneficioPipelineA = async (pagina: number): Promise<LecturaBeneficio> =>
  apiFetch(URL + '/evaluar', { method: 'POST', body: { pagina } });
/** Activa la membresía de los usuarios confirmados que aún cumplan. */
export const confirmarBeneficioPipelineA = async (usuarios: string[]): Promise<{ evaluados: number; otorgados: number }> =>
  apiFetch(URL + '/evaluar', { method: 'POST', body: { usuarios } });

export type BeneficioOtorgado = {
  id: string; correo: string; perfiles: PerfilLecturaBeneficio[]; veces: number; estado: 'VIGENTE' | 'VENCIDO' | 'SIN_EFECTO';
  fechaActivacion: string; fechaVencimiento: string; referidos: string[]; ventas: number;
  regla: { nombre: string; meta: number | null; montoMinimoVentas: number | null };
};
export type ListaBeneficiosOtorgados = { total: number; pagina: number; paginas: number; filas: BeneficioOtorgado[] };
export const consultarBeneficiosOtorgados = async (pagina: number): Promise<ListaBeneficiosOtorgados> =>
  apiFetch(`${URL}/otorgados?pagina=${pagina}`, { method: 'GET', cache: 'no-store' });

export type NombreCatalogoBeneficio = 'condiciones' | 'efectos';
export type ElementoBeneficio = { codigo: string; label: string; descripcion: string; orden: number; activo: boolean; enUso: boolean };
export type CatalogoBeneficio = { elementos: ElementoBeneficio[]; disponibles: string[] };
export type ElementoBeneficioForm = Omit<ElementoBeneficio, 'enUso'>;
export const consultarCatalogoBeneficio = async (catalogo: NombreCatalogoBeneficio): Promise<CatalogoBeneficio> =>
  apiFetch(`${URL}/${catalogo}`, { method: 'GET', cache: 'no-store' });
export const crearElementoBeneficio = (catalogo: NombreCatalogoBeneficio, body: ElementoBeneficioForm) =>
  apiFetch(`${URL}/${catalogo}`, { method: 'POST', body });
export const actualizarElementoBeneficio = (catalogo: NombreCatalogoBeneficio, { codigo, ...body }: ElementoBeneficioForm) =>
  apiFetch(`${URL}/${catalogo}/${encodeURIComponent(codigo)}`, { method: 'PUT', body });
export const eliminarElementoBeneficio = (catalogo: NombreCatalogoBeneficio, codigo: string) =>
  apiFetch(`${URL}/${catalogo}/${encodeURIComponent(codigo)}`, { method: 'DELETE' });

import { apiFetch } from '../api';
import { normalizarDtoContable } from './contabilidadDto';
import type { EntidadContable, CuentaContable, ParametroContable, PeriodoContable, SimulacionContable, LibroGenerado, CatalogoContable, SolicitudContable } from './contabilidadTipos';

/** Adaptador HTTP único. Ningún componente visual importa apiFetch ni construye peticiones. */
const raiz = '/api/contabilidad';
const ruta = (entidad: string, recurso: string) => `${raiz}/entidades/${encodeURIComponent(entidad)}/${recurso}`;
async function leer<T>(url: string): Promise<T> { const r = await apiFetch<{ data: T }>(url); return normalizarDtoContable(r.data); }
async function escribir<T>(url: string, body: unknown, method = 'POST'): Promise<T> { const r = await apiFetch<{ data: T }>(url, { method, body }); return normalizarDtoContable(r.data); }
const query = (filtro: Record<string, string | number>) => new URLSearchParams(Object.entries(filtro).map(([k, v]) => [k, String(v)])).toString();
export const contabilidadApi = {
  catalogo: () => leer<CatalogoContable>(`${raiz}/catalogo`),
  entidades: () => leer<EntidadContable[]>(`${raiz}/entidades`),
  crearEntidad: (body: unknown) => escribir<EntidadContable>(`${raiz}/entidades`, body),
  actualizarEntidad: (entidad: string, body: unknown) => escribir<EntidadContable>(`${raiz}/entidades/${encodeURIComponent(entidad)}`, body, 'PUT'),
  cuentas: (entidad: string) => leer<CuentaContable[]>(ruta(entidad, 'cuentas')),
  guardarCuenta: (entidad: string, body: unknown, id?: string) => escribir<CuentaContable>(ruta(entidad, id ? `cuentas/${encodeURIComponent(id)}` : 'cuentas'), body, id ? 'PUT' : 'POST'),
  parametros: (entidad: string) => leer<ParametroContable[]>(ruta(entidad, 'parametros')),
  crearParametro: (entidad: string, body: unknown) => escribir<ParametroContable>(ruta(entidad, 'parametros'), body),
  aprobar: (entidad: string, id: string, hechoPrueba?: unknown) => escribir<ParametroContable>(ruta(entidad, `parametros/${encodeURIComponent(id)}/aprobar`), { hechoPrueba }),
  simularRevision: (entidad: string, id: string, body: unknown) => escribir<SimulacionContable>(ruta(entidad, `parametros/${encodeURIComponent(id)}/simular`), body),
  retirar: (entidad: string, id: string, body: unknown) => escribir<ParametroContable>(ruta(entidad, `parametros/${encodeURIComponent(id)}/retirar`), body),
  periodos: (entidad: string) => leer<PeriodoContable[]>(ruta(entidad, 'periodos')),
  crearPeriodo: (entidad: string, body: unknown) => escribir<PeriodoContable>(ruta(entidad, 'periodos'), body),
  control: (entidad: string, id: string, body: unknown) => escribir<PeriodoContable>(ruta(entidad, `periodos/${encodeURIComponent(id)}/controles`), body),
  estadoPeriodo: (entidad: string, id: string, body: unknown) => escribir<PeriodoContable>(ruta(entidad, `periodos/${encodeURIComponent(id)}/estado`), body),
  conciliaciones: (entidad: string, periodoId: string, page = 1) => leer<{ data: Record<string, unknown>[]; total: number }>(ruta(entidad, `conciliaciones?${query({ periodoId, page })}`)),
  crearConciliacion: (entidad: string, body: unknown) => escribir<Record<string, unknown>>(ruta(entidad, 'conciliaciones'), body),
  simular: (entidad: string, body: unknown) => escribir<SimulacionContable>(ruta(entidad, 'simular'), body),
  encolar: (entidad: string, body: unknown) => escribir<SolicitudContable>(ruta(entidad, 'eventos'), body),
  solicitarMovimiento: (entidad: string, id: string, body: unknown) => escribir<SolicitudContable>(ruta(entidad, `movimientos/${encodeURIComponent(id)}/solicitar`), body),
  procesar: (entidad: string) => escribir<{ estado: string; motivo?: string }[]>(ruta(entidad, 'procesar'), {}),
  solicitudes: (entidad: string) => leer<SolicitudContable[]>(ruta(entidad, 'eventos')),
  actividad: (entidad: string) => leer<Record<string, unknown>[]>(ruta(entidad, 'actividad')),
  reintentar: (entidad: string, id: string) => escribir<SolicitudContable>(ruta(entidad, `eventos/${encodeURIComponent(id)}/reintentar`), {}),
  reversar: (entidad: string, id: string, body: unknown) => escribir<Record<string, unknown>>(ruta(entidad, `asientos/${encodeURIComponent(id)}/reversar`), body),
  libro: (entidad: string, codigo: string, filtro: Record<string, string | number>) => leer<LibroGenerado>(ruta(entidad, `libros/${encodeURIComponent(codigo)}?${query(filtro)}`)),
  /** Descarga la página visible usando la autenticación y el manejo centralizado de errores existentes. */
  async exportar(entidad: string, codigo: string, filtro: Record<string, string | number>): Promise<void> {
    const response = await apiFetch<Response>(ruta(entidad, `libros/${encodeURIComponent(codigo)}/exportar?${query(filtro)}`), { responseType: 'raw' });
    const blob = await response.blob(); const url = URL.createObjectURL(blob); const link = document.createElement('a');
    try { link.href = url; link.download = `libro-${codigo.replace(/[^a-zA-Z0-9_-]/g, '_')}-pagina-${filtro.page || 1}.csv`; link.click(); }
    finally { URL.revokeObjectURL(url); }
  },
};

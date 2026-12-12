/**
 * Transformaciones puras de la tabla «herencias por usuario»: normalización de filas, etiquetas de tenant,
 * filtros y paginación. Sin estado ni HTTP, para poder probarlas aisladas de la vista.
 */

/** Valor que representa «sin filtro» en los selectores de tenant y usuario. */
export const TODOS = '__todos__';

/** Referencia a un documento tal como llega del backend (poblada o solo el id). */
interface ReferenciaCruda {
  _id?: unknown;
  iud?: unknown;
  id?: unknown;
}

/** Fila de herencia tal como la devuelve el listado del backend. */
export interface HerenciaCruda extends ReferenciaCruda {
  vistas?: Array<ReferenciaCruda & { name?: string; path?: string }>;
  acciones?: Array<ReferenciaCruda & { etiquetas?: string; method?: string }>;
  usuariosTenant?: Array<ReferenciaCruda & { correo?: string; nombre?: string; rol?: string }>;
  usuarioId?: (ReferenciaCruda & { correo?: string; email?: string; nombre?: string; name?: string }) | null;
  rolId?: { rol?: string; nombre?: string } | null;
  tenantGlobal?: (ReferenciaCruda & { codigoJerarquia?: string }) | null;
  tenantSuperTenant?: ReferenciaCruda | string | null;
}

export interface EtiquetaTenant {
  clave: string;
  etiqueta: string;
}

export interface VistaHerencia {
  id: string;
  nombre: string;
  ruta: string;
}

export interface FilaHerenciaUsuario {
  id: string;
  tenantClave: string;
  tenantEtiqueta: string;
  usuarioId: string;
  usuarioTxt: string;
  usuarioNombre: string;
  rol: string;
  vistas: VistaHerencia[];
  acciones: string[];
}

/** Extrae el id de una referencia poblada o plana. */
export const idDeReferencia = (ref: unknown): string => {
  const r = ref as ReferenciaCruda | null | undefined;
  return String(r?._id || r?.iud || r?.id || r || '').trim();
};

/** Últimos 8 caracteres de un id, para etiquetas legibles. */
const finDe = (id: string): string => (id.length > 8 ? id.slice(-8) : id);

/**
 * Construye la función que etiqueta el tenant de una herencia a partir de los catálogos cargados.
 * @param tenantGlobales Catálogo de tenants globales.
 * @param superAdmins Contadores de TenantSuperAdmin (se usa la primera etiqueta de cada id).
 */
export function crearEtiquetadorTenant(
  tenantGlobales: Array<{ id?: unknown; label?: unknown }> | null | undefined,
  superAdmins: Array<{ id?: unknown; tenantSuperAdminId?: unknown; label?: unknown; codigoJerarquia?: unknown }>,
): (row: HerenciaCruda) => EtiquetaTenant {
  const tgPorId = new Map<string, string>();
  (tenantGlobales || []).forEach((t) => {
    const id = idDeReferencia(t?.id);
    if (id) tgPorId.set(id, String(t?.label || '').split('|')[0].trim());
  });
  const saPorId = new Map<string, string>();
  superAdmins.forEach((s) => {
    const id = idDeReferencia(s?.id || s?.tenantSuperAdminId);
    if (!id) return;
    const label = String(s?.label || s?.codigoJerarquia || '').trim();
    if (label && !saPorId.has(id)) saPorId.set(id, label);
  });
  return (row) => {
    const tg = idDeReferencia(row?.tenantGlobal);
    if (tg) {
      const nombre = tgPorId.get(tg) || String(row?.tenantGlobal?.codigoJerarquia || '') || `TG …${finDe(tg)}`;
      return { clave: `tg:${tg}`, etiqueta: `TG · ${nombre}` };
    }
    const sa = idDeReferencia(row?.tenantSuperTenant);
    if (sa) {
      const larga = saPorId.get(sa) || `SA …${finDe(sa)}`;
      // Quita el ruido técnico de la etiqueta del catálogo (seq, rama padre, sufijo de id).
      const corta = larga.split('·').map((x) => x.trim())
        .filter((x) => x && !/^seq/i.test(x) && !/^rama/i.test(x) && !/^…?[0-9a-f]{6,}$/i.test(x)).join(' · ');
      return { clave: `sa:${sa}`, etiqueta: corta || larga };
    }
    return { clave: 'sin-tenant', etiqueta: 'Sin tenant' };
  };
}

/**
 * La herencia pertenece al TENANT: se lista una fila por cada usuario del tenant (usuariosTenant).
 * Si el servidor no los trae, se usa el usuario con el que quedó registrada la herencia.
 */
export function normalizarFilaHerencia(
  row: HerenciaCruda,
  etiquetaTenant: (row: HerenciaCruda) => EtiquetaTenant,
): FilaHerenciaUsuario[] {
  const tenant = etiquetaTenant(row);
  const vistas = (Array.isArray(row?.vistas) ? row.vistas : []).map((v) => ({
    id: idDeReferencia(v),
    nombre: String(v?.name || v?.path || idDeReferencia(v) || '-'),
    ruta: String(v?.path || ''),
  }));
  const acciones = (Array.isArray(row?.acciones) ? row.acciones : [])
    .map((a) => String(a?.etiquetas || a?.method || idDeReferencia(a) || '').trim())
    .filter(Boolean);

  const destinatarios = Array.isArray(row?.usuariosTenant) && row.usuariosTenant.length
    ? row.usuariosTenant.map((u) => ({
        usuarioId: idDeReferencia(u),
        correo: String(u?.correo || '').trim(),
        nombre: String(u?.nombre || '').trim(),
        rol: String(u?.rol || '').trim(),
      }))
    : [{
        usuarioId: idDeReferencia(row?.usuarioId),
        correo: String(row?.usuarioId?.correo || row?.usuarioId?.email || '').trim(),
        nombre: String(row?.usuarioId?.nombre || row?.usuarioId?.name || '').trim(),
        rol: String(row?.rolId?.rol || row?.rolId?.nombre || '').trim(),
      }];

  return destinatarios.map((d) => ({
    id: `${idDeReferencia(row)}:${d.usuarioId || d.correo}`,
    tenantClave: tenant.clave,
    tenantEtiqueta: tenant.etiqueta,
    usuarioId: d.usuarioId,
    usuarioTxt: d.correo || d.nombre || d.usuarioId || 'Sin usuario',
    usuarioNombre: d.correo && d.nombre ? d.nombre : '',
    rol: d.rol || '-',
    vistas,
    acciones,
  }));
}

/** Opciones únicas de un selector, ordenadas por etiqueta. */
const opcionesOrdenadas = (pares: Array<[string, string]>): Array<{ clave: string; etiqueta: string }> =>
  [...new Map(pares)].map(([clave, etiqueta]) => ({ clave, etiqueta })).sort((a, b) => a.etiqueta.localeCompare(b.etiqueta));

/** Tenants presentes en las filas. */
export const opcionesTenantDeFilas = (filas: FilaHerenciaUsuario[]) =>
  opcionesOrdenadas(filas.map((f) => [f.tenantClave, f.tenantEtiqueta]));

/** Usuarios ofrecidos: dependen del tenant elegido. */
export const opcionesUsuarioDeFilas = (filas: FilaHerenciaUsuario[], tenantSel: string) =>
  opcionesOrdenadas(
    filas
      .filter((f) => tenantSel === TODOS || f.tenantClave === tenantSel)
      .map((f) => [f.usuarioId || f.usuarioTxt, f.usuarioTxt]),
  );

/** Aplica tenant, usuario y búsqueda libre (usuario, rol, tenant, acciones, vistas y rutas). */
export function filtrarFilasHerencia(
  filas: FilaHerenciaUsuario[],
  { tenantSel, usuarioSel, busqueda }: { tenantSel: string; usuarioSel: string; busqueda: string },
): FilaHerenciaUsuario[] {
  const q = busqueda.trim().toLowerCase();
  return filas.filter((f) => {
    if (tenantSel !== TODOS && f.tenantClave !== tenantSel) return false;
    if (usuarioSel !== TODOS && (f.usuarioId || f.usuarioTxt) !== usuarioSel) return false;
    if (!q) return true;
    const texto = `${f.usuarioTxt} ${f.usuarioNombre} ${f.rol} ${f.tenantEtiqueta} ${f.acciones.join(' ')} ${f.vistas.map((v) => `${v.nombre} ${v.ruta}`).join(' ')}`;
    return texto.toLowerCase().includes(q);
  });
}

export { paginarFilas } from '@/app/services/listas/paginarFilas';

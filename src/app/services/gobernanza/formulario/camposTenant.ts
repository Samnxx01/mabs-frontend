/**
 * Listas y resúmenes de tenants, herencias y usuarios del formulario de gobernanza, movidos tal cual desde
 * GobernanzaFormFieldsInner (§ Componentes sin lógica). Funciones puras.
 */
import { comoLista, leerProp } from '@/app/services/gobernanza/support/objetoAbiertoGobernanza';
import {
  collectAllNodes,
  idsPermisoRefsCoinciden,
  isTenantSuperAdminScopeOption,
  type CatalogSelection,
  type HeredaGlobalOption,
  type NodoRuta,
} from '@/app/services/gobernanza/support/parametrosGobernanzaPureHelpers';

/** Línea «JWT: …» con el alcance del actor, o `null` si la sesión no trae ningún dato. */
export const resumenJwtActor = (actor: unknown): string | null => {
  const actorRolJwt = String(leerProp(actor, 'rol') || '').trim();
  const actorTsaJwt = String(leerProp(actor, 'tenantSuperAdminId') || '').trim();
  const actorTgJwt = String(leerProp(actor, 'tenantGlobalId') || '').trim();
  const actorTcJwt = String(leerProp(actor, 'tenantCorporativoId') || '').trim();
  return (actorRolJwt || actorTsaJwt || actorTgJwt || actorTcJwt)
    ? `JWT: ${actorRolJwt || 'SIN_ROL'} | TSA:${actorTsaJwt || '-'} | TG:${actorTgJwt || '-'} | TC:${actorTcJwt || '-'}`
    : null;
};

/** Id del tenant corporativo de una fila de herencia (documento poblado o id suelto). */
export const tenantCorporativoDeHerencia = (row: unknown): string =>
  String(leerProp(row, 'tenantCorporativo', '_id') || leerProp(row, 'tenantCorporativo') || '').trim();

/** Solo tenantGlobales reales: fuera las opciones de rama tenantSuperAdmin. */
export const soloTenantGlobalesReales = <T extends { id: string }>(opciones: T[]): T[] =>
  opciones.filter((t) => !isTenantSuperAdminScopeOption(t.id));

export const separarOpcionesPorScope = <T extends { id: string }>(opciones: T[]): { scopeOpts: T[]; tgOpts: T[] } => ({
  scopeOpts: opciones.filter((t) => isTenantSuperAdminScopeOption(String(t.id))),
  tgOpts: opciones.filter((t) => !isTenantSuperAdminScopeOption(String(t.id))),
});

/** Reparte el valor elegido entre el selector de rama SuperAdmin y el de tenant global. */
export const valorSegunScope = (actual: string): { scopeVal: string; tgVal: string } => ({
  scopeVal: isTenantSuperAdminScopeOption(actual) ? actual : '',
  tgVal: actual && !isTenantSuperAdminScopeOption(actual) ? actual : '',
});

/** Id del SuperAdmin dentro de una opción de rama; vacío si la opción no es de rama. */
export const saIdDeOpcionScope = (valor: string, prefijo: string): string =>
  valor && isTenantSuperAdminScopeOption(valor) ? valor.slice(prefijo.length) : '';

/** Metadatos del SuperAdmin solo si traen nombre o correo de su usuario. */
export const superAdminConUsuario = <M extends { id?: unknown; usuarioNombre?: unknown; usuarioCorreo?: unknown }>(
  counters: M[],
  saId: string,
): M | null => {
  const meta = counters.find((x) => String(x.id) === saId);
  if (!meta?.usuarioNombre && !meta?.usuarioCorreo) return null;
  return meta as M;
};

export const primerUsuarioDe = (porTenant: Record<string, string[] | undefined>, tenantId: string): string =>
  String((porTenant[tenantId] ?? [])[0] || '');

/** Suites que contienen al menos un nodo (de cualquier tipo) incluido en las vistas de la herencia elegida. */
export const suitesConVistasDeHerencia = (
  rutasJerarquia: NodoRuta[],
  vistasCatalogo: { id: string }[],
  herenciaElegida: string,
): NodoRuta[] => {
  const vistaIdsEnHerencia = new Set(vistasCatalogo.map((v) => v.id));
  return rutasJerarquia.filter((s) => {
    if (!Array.isArray(s.children) || s.children.length === 0) return false;
    if (!herenciaElegida) return false;
    if (vistaIdsEnHerencia.size === 0) return false;
    return collectAllNodes(s.children).some((node) => vistaIdsEnHerencia.has(String(leerProp(node, '_id'))));
  });
};

/** Añade «Mi Tenant Global» al principio cuando el propio del actor no está entre los visibles. */
export const tenantGlobalesConElPropio = (
  tenantGlobales: Array<{ id: string; label: string; corporativo?: string }>,
  actorTenantGlobalId: string,
) => {
  const opciones = tenantGlobales.filter((item) => !isTenantSuperAdminScopeOption(item.id));
  return actorTenantGlobalId && !opciones.some((item) => item.id === actorTenantGlobalId)
    ? [{ id: actorTenantGlobalId, label: 'Mi Tenant Global', corporativo: '' }, ...opciones]
    : opciones;
};

/** Une las herencias/reglas del tenant con las de los usuarios elegidos; ante el mismo id manda la del tenant. */
export const unirOpcionesHerencia = (
  delTenant: HeredaGlobalOption[],
  deUsuarios: HeredaGlobalOption[],
): HeredaGlobalOption[] => {
  const m = new Map<string, HeredaGlobalOption>();
  delTenant.forEach((o) => m.set(o.id, o));
  deUsuarios.forEach((o) => {
    if (!m.has(o.id)) m.set(o.id, o);
  });
  return Array.from(m.values());
};

/** Vistas y acciones de la herencia elegida; si no es un documento de herencia (p. ej. una regla) queda vacío. */
export const seleccionDesdeHerencia = (filas: unknown[], herenciaId: string): CatalogSelection => {
  const h = filas.find((row) => String(leerProp(row, 'iud') || leerProp(row, '_id') || '').trim() === herenciaId);
  if (!h) return { vistas: [], acciones: [] };
  const vistasIds = comoLista(leerProp(h, 'vistas'))
    .map((v) => String(leerProp(v, '_id') || v || '').trim())
    .filter(Boolean);
  const accionesIds = comoLista(leerProp(h, 'acciones'))
    .map((a) => String(leerProp(a, '_id') || a || '').trim())
    .filter(Boolean);
  return { vistas: vistasIds, acciones: accionesIds };
};

export const herenciasDeUsuario = <T>(herencias: T[], usuarioId: string): T[] =>
  herencias.filter((h) => String(leerProp(h, 'usuarioId', '_id') || leerProp(h, 'usuarioId') || '').trim() === usuarioId);

/** Tenants globales donde ya está parametrizado un usuario, con el conteo de la primera herencia de cada uno. */
export const tenantsDeHerencias = (herencias: unknown[]) => {
  const tgsMap = new Map<string, { id: string; label: string; vistas: number; acciones: number }>();
  herencias.forEach((h) => {
    const tgId = String(leerProp(h, 'tenantGlobal', '_id') || leerProp(h, 'tenantGlobal') || '').trim();
    if (!tgId || tgsMap.has(tgId)) return;
    tgsMap.set(tgId, {
      id: tgId,
      label: String(leerProp(h, 'tenantGlobal', 'correo') || leerProp(h, 'tenantGlobal', 'label') || tgId),
      vistas: comoLista(leerProp(h, 'vistas')).length,
      acciones: comoLista(leerProp(h, 'acciones')).length,
    });
  });
  return Array.from(tgsMap.values());
};

export const resumenHerenciaExistente = (h: unknown) => ({
  hId: String(leerProp(h, 'iud') || leerProp(h, '_id') || ''),
  vistas: comoLista(leerProp(h, 'vistas')).length,
  acciones: comoLista(leerProp(h, 'acciones')).length,
  tgRef: String(leerProp(h, 'tenantGlobal', 'label') || leerProp(h, 'tenantGlobal', 'correo') || leerProp(h, 'tenantGlobal') || ''),
  tcRef: String(leerProp(h, 'tenantCorporativo', 'label') || leerProp(h, 'tenantCorporativo', 'correo') || leerProp(h, 'tenantCorporativo') || ''),
});

export const alternarUsuarioDestino = (actuales: string[] | undefined, usuarioId: string, marcado: boolean): string[] => {
  const curr = actuales || [];
  return marcado ? [...curr, usuarioId] : curr.filter((id) => id !== usuarioId);
};

export const politicaMarcada = (seleccionadas: string[], id: string): boolean =>
  seleccionadas.some((sid) => sid === id || idsPermisoRefsCoinciden(sid, id));

export const idsDePoliticas = <P>(politicas: P[], politicaRuntimeId: (politica: P) => string): string[] =>
  politicas.map((p) => politicaRuntimeId(p)).filter(Boolean);

/** Campo multiselección guardado como texto separado por comas. */
export const valoresSeparadosPorComa = (valor: string): string[] =>
  valor.split(',').map((v) => v.trim()).filter(Boolean);

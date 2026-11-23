import { type InventarioConfigTarjeta, type InventarioJerarquiaSaCounterIndice, type InventarioTenantGlobalOpcion, type InventarioTenantSuperAdminOpcion } from '@/app/services/inventarioService';
import { type UsuarioOption } from '@/app/services/routesService';
import { normalizePathKey, resolveModuleCatalogToPathRow as resolveModuleRouteRow } from '../../inventario/inventarioFormularioPathMatch';
import { isOpaqueDocumentId, normalizePublicIdForApi } from '@/app/utils/entityPublicId';

/** Tipos, constantes y utilidades de InventarioFormulariosTenantModal, separados del componente y de su hook. */
export type InventarioFormulariosTenantSavePayload = {
  modoAsignacion: 'USUARIO';
  habilitado: boolean;
  soloDios: boolean;
  tenantIds: string[];
  usuarioIds: string[];
  rutas: Array<{ rutaId: string; path: string; name: string; tipoNodo: string }>;
};


export type FormRow = {
  id: string;
  name: string;
  path: string;
  tipoNodo: string;
  formulariosConfig?: {
    habilitado?: boolean;
    modoAsignacion?: string;
    tenantIds?: string[];
    usuarioIds?: string[];
    soloDios?: boolean;
  };
};


export type InventarioConfigModule = {
  tab?: string;
  title: string;
  description?: string;
  path: string;
};

/** Contexto de tarjeta ConfigInventario al abrir «Autorizar» en una fila concreta. */

export type InventarioAutorizacionFocusTarjeta = {
  catalogPath: string;
  menuPath?: string;
  tab?: string;
  tarjetaId?: string;
  rutaId?: string | null;
  tenantSuperAdminId?: string | null;
};


export type InventarioFormulariosTenantModalProps = {
  modules?: InventarioConfigModule[];
  /** Tras un PUT exitoso (al menos una ruta actualizada); p. ej. refrescar paths en ConfigInventario. */
  onFormulariosAutorizacionApplied?: () => void;
  /** Modal: modulo de inventario + formularios (parametrizacion menu). */
  openParametrizacion?: boolean;
  onOpenParametrizacionChange?: (open: boolean) => void;
  /** Modal: tenant SA, tenant global y usuarios autorizados. */
  openAutorizacion?: boolean;
  onOpenAutorizacionChange?: (open: boolean) => void;
  /** @deprecated Usar openAutorizacion */
  open?: boolean;
  /** @deprecated Usar onOpenAutorizacionChange */
  onOpenChange?: (open: boolean) => void;
  /** Al abrir, preselecciona este modulo del catalogo (path). */
  focusModulePath?: string | null;
  /** Datos de la tarjeta parametrizada (ruta, SA, modulo) para precargar el modal. */
  focusTarjeta?: InventarioAutorizacionFocusTarjeta | null;
  /** Alcance tenantSuperAdmin heredado del formulario padre (p. ej. ConfigInventario / JWT). */
  alcanceTenantSuperAdminId?: string | null;
  /** Si false, no muestra los botones disparadores (solo control externo). */
  showTrigger?: boolean;
};

/** Quita marcas diacriticas para que "inventario" coincida con "inventário" y similares. */

export function stripDiacritics(s: string): string {
  try {
    return s.normalize('NFD').replace(/\p{M}/gu, '');
  } catch {
    return s;
  }
}

/** IDs válidos para API: ObjectId legacy o UUID público (iud). */

export function esIdApiValido(id: string | null | undefined): boolean {
  return isOpaqueDocumentId(normalizePublicIdForApi(id));
}


export function normalizarIdApi(id: string | null | undefined): string {
  const norm = normalizePublicIdForApi(id);
  return esIdApiValido(norm) ? norm : '';
}

/** Filtro por palabras: todas las tokens deben aparecer en name+path+tipoNodo+id (insensible a acentos). */

export function rowMatchesNeedle(row: FormRow, needle: string): boolean {
  const raw = needle.trim();
  if (!raw) return true;
  const hay = stripDiacritics(`${row.name} ${row.path} ${row.tipoNodo} ${row.id}`.toLowerCase());
  const tokens = stripDiacritics(raw.toLowerCase())
    .split(/\s+/)
    .map((t) => t.trim())
    .filter(Boolean);
  if (!tokens.length) return true;
  return tokens.every((t) => hay.includes(t));
}


export function matchesUsuarioNombreCorreo(u: UsuarioOption, needle: string): boolean {
  const n = needle.trim().toLowerCase();
  if (!n) return true;
  const hay = `${u.nombre} ${u.correo}`.toLowerCase();
  return hay.includes(n);
}


export function matchesTenantSuperAdminRow(t: InventarioTenantSuperAdminOpcion, needle: string): boolean {
  const n = needle.trim().toLowerCase();
  if (!n) return true;
  const cod = t.codigoJerarquia != null ? String(t.codigoJerarquia) : '';
  return `${t.label} ${t.iud} ${cod}`.toLowerCase().includes(n);
}


export function matchesTenantGlobalRow(t: InventarioTenantGlobalOpcion, needle: string): boolean {
  const n = needle.trim().toLowerCase();
  if (!n) return true;
  const cod = t.codigoJerarquia != null ? String(t.codigoJerarquia) : '';
  return `${t.label} ${t.iud} ${cod}`.toLowerCase().includes(n);
}


export function mergeTenantGlobalesListas(
  listas: InventarioTenantGlobalOpcion[][],
): InventarioTenantGlobalOpcion[] {
  const map = new Map<string, InventarioTenantGlobalOpcion>();
  for (const lista of listas) {
    for (const t of lista) {
      if (!map.has(t.iud)) map.set(t.iud, t);
    }
  }
  return [...map.values()];
}


export function mergeUsuariosListas(listas: UsuarioOption[][]): UsuarioOption[] {
  const map = new Map<string, UsuarioOption>();
  for (const lista of listas) {
    for (const u of lista) {
      if (!map.has(u.iud)) map.set(u.iud, u);
    }
  }
  return [...map.values()];
}


export function mergeSaArbolListas(listas: InventarioTenantSuperAdminOpcion[][]): InventarioTenantSuperAdminOpcion[] {
  const map = new Map<string, InventarioTenantSuperAdminOpcion>();
  for (const lista of listas) {
    for (const t of lista) {
      if (!map.has(t.iud)) map.set(t.iud, t);
    }
  }
  return [...map.values()].sort(
    (a, b) =>
      (a.secuenciaJerarquia ?? Number.MAX_SAFE_INTEGER) - (b.secuenciaJerarquia ?? Number.MAX_SAFE_INTEGER) ||
      String(a.codigoJerarquia || '').localeCompare(String(b.codigoJerarquia || '')),
  );
}


export function mergeJerarquiaSaListas(listas: InventarioJerarquiaSaCounterIndice[][]): InventarioJerarquiaSaCounterIndice[] {
  const map = new Map<string, InventarioJerarquiaSaCounterIndice>();
  for (const lista of listas) {
    for (const row of lista) {
      if (!map.has(row.tenantSuperAdminId)) map.set(row.tenantSuperAdminId, row);
    }
  }
  return [...map.values()].sort(
    (a, b) =>
      (a.secuenciaJerarquia ?? Number.MAX_SAFE_INTEGER) - (b.secuenciaJerarquia ?? Number.MAX_SAFE_INTEGER) ||
      String(a.codigoJerarquia || '').localeCompare(String(b.codigoJerarquia || '')),
  );
}

/** Todos los tenantSuperAdmin visibles en la rama (counters + arbol). */

export function extraerSaIdsRamaDesdeOpciones(
  saArbolRama: InventarioTenantSuperAdminOpcion[],
  jerarquiaSaCounters: InventarioJerarquiaSaCounterIndice[],
  anclaId?: string | null,
): string[] {
  const ids = new Set<string>();
  jerarquiaSaCounters.forEach((row) => {
    const id = normalizarIdApi(row.tenantSuperAdminId);
    if (id) ids.add(id);
  });
  saArbolRama.forEach((t) => {
    const id = normalizarIdApi(t.iud);
    if (id) ids.add(id);
  });
  if (ids.size) return [...ids];
  const ancla = normalizarIdApi(anclaId ?? null);
  return ancla ? [ancla] : [];
}


export function toCheckedMap(ids: string[]): Record<string, boolean> {
  return ids.reduce<Record<string, boolean>>((acc, id) => {
    const norm = normalizarIdApi(id);
    if (norm) acc[norm] = true;
    return acc;
  }, {});
}


export function usuarioIdsDesdeFormulariosConfig(rows: FormRow[]): string[] {
  const set = new Set<string>();
  rows.forEach((row) => {
    const ids = Array.isArray(row.formulariosConfig?.usuarioIds) ? row.formulariosConfig?.usuarioIds : [];
    ids?.forEach((id) => {
      const norm = normalizarIdApi(id);
      if (norm) set.add(norm);
    });
  });
  return [...set];
}


export function resolverRutaIdDesdeTarjetaConfig(tarjeta: InventarioConfigTarjeta, formRows: FormRow[]): string | null {
  const rid = normalizarIdApi(tarjeta.rutaId);
  if (rid) {
    if (formRows.some((row) => normalizarIdApi(row.id) === rid)) return rid;
    return rid;
  }
  const pathKey = normalizePathKey(tarjeta.path || '');
  if (!pathKey) return null;
  const byPath = formRows.find((row) => normalizePathKey(row.path) === pathKey);
  return byPath ? normalizarIdApi(byPath.id) : null;
}


export function tarjetaConfigMatchesNeedle(tarjeta: InventarioConfigTarjeta, needle: string): boolean {
  const raw = needle.trim();
  if (!raw) return true;
  const hay = stripDiacritics(
    `${tarjeta.titulo} ${tarjeta.descripcion} ${tarjeta.path} ${tarjeta.moduloPath || ''} ${tarjeta.tab || ''} ${tarjeta.id} ${tarjeta.tenantSuperAdminId || ''}`.toLowerCase(),
  );
  const tokens = stripDiacritics(raw.toLowerCase())
    .split(/\s+/)
    .filter(Boolean);
  return tokens.every((token) => hay.includes(token));
}


export function buildTarjetaConfigPayload(
  tarjeta: InventarioConfigTarjeta | null | undefined,
): {
  tab?: string | null;
  moduloPath?: string | null;
  tituloModulo?: string | null;
  descripcionModulo?: string | null;
  iconKey?: string | null;
} | undefined {
  if (!tarjeta) return undefined;
  return {
    tab: tarjeta.tab ?? null,
    moduloPath: tarjeta.moduloPath ?? null,
    tituloModulo: tarjeta.titulo,
    descripcionModulo: tarjeta.descripcion || null,
    iconKey: tarjeta.iconKey ?? null,
  };
}


export function resolveFocusedRouteRow(
  formRows: FormRow[],
  focusTarjeta: InventarioAutorizacionFocusTarjeta | null | undefined,
  focusModulePath: string | null | undefined,
): FormRow | null {
  const rutaId = normalizarIdApi(focusTarjeta?.rutaId ?? null);
  if (rutaId) {
    const byId = formRows.find((row) => normalizarIdApi(row.id) === rutaId);
    if (byId) return byId;
  }

  const menuPath = String(focusTarjeta?.menuPath || '').trim();
  if (menuPath) {
    const { row } = resolveModuleRouteRow(menuPath, formRows);
    if (row) return row;
  }

  const catalogPath = String(focusTarjeta?.catalogPath || focusModulePath || '').trim();
  if (catalogPath) {
    const { row } = resolveModuleRouteRow(catalogPath, formRows);
    if (row) return row;
  }

  const tab = String(focusTarjeta?.tab || '').trim();
  if (tab) {
    const byTabHint = formRows.find((row) => {
      const path = normalizePathKey(row.path);
      return path.includes(`/${tab}`) || path.includes(tab.replace(/-/g, ''));
    });
    if (byTabHint) return byTabHint;
  }

  return null;
}


export function resolveCatalogPathForFocus(
  focusTarjeta: InventarioAutorizacionFocusTarjeta | null | undefined,
  focusModulePath: string | null | undefined,
  modules: InventarioConfigModule[],
): string | null {
  const catalogPath = String(focusTarjeta?.catalogPath || focusModulePath || '').trim();
  if (catalogPath) {
    const key = normalizePathKey(catalogPath);
    const match = modules.find((m) => normalizePathKey(m.path) === key);
    return match?.path ?? catalogPath;
  }
  const tab = String(focusTarjeta?.tab || '').trim();
  if (tab) {
    const byTab = modules.find((m) => String(m.tab || '') === tab);
    if (byTab) return byTab.path;
  }
  return null;
}


export function usuarioIdsPermitidosParaSa(
  saId: string,
  usuarioIds: string[],
  usuarios: UsuarioOption[],
): string[] {
  const saNorm = normalizarIdApi(saId);
  if (!saNorm) return [];
  const porId = new Map(usuarios.map((u) => [u.iud, u]));
  return usuarioIds.filter((uid) => {
    const u = porId.get(uid);
    if (!u) return false;
    const uSa = normalizarIdApi(u.tenantSuperAdmin);
    return Boolean(uSa && uSa === saNorm);
  });
}


export function usuarioPerteneceAlgunaSaMarcada(
  usuarioId: string,
  saIds: string[],
  usuarios: UsuarioOption[],
): boolean {
  return saIds.some((saId) => usuarioIdsPermitidosParaSa(saId, [usuarioId], usuarios).length > 0);
}

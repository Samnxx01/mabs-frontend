/** Perfiles corporativos visibles según el alcance del JWT (selector y detalle). */
import { apiFetch } from '../api';
import { resolveApiEntityId } from '../../utils/normalizeMongoId';
import { getPerfilesCorporativosParaCodigo } from '../rutas/tiposNodoRutaService';

export type PerfilCorporativoScopeOpcion = {
  id: string;
  perfilCorporativoId: string;
  label: string;
  razonSocial: string;
  estadoPerfilCorporativo?: string;
  publicar?: boolean;
};

/** Valor del select para iniciar registro de perfil nuevo (solo formulario de alta). */
export const PERFIL_CORPORATIVO_NUEVO_ID = '__nuevo_perfil_corporativo__';

export type PerfilCorporativoScopeJwt = {
  tenantSuperAdminId?: string | null;
  tenantGlobalId?: string | null;
  tenantCorporativoId?: string | null;
};

export type PerfilCorporativoScopeResult = {
  opciones: PerfilCorporativoScopeOpcion[];
  /** false cuando el JWT trae tenantCorporativoId (perfil fijo parametrizado). */
  selectorEditable: boolean;
  modo: 'catalogo_completo' | 'tenant_corporativo' | 'legacy';
  /** Perfil a cargar automáticamente (SA/TG/TC con corporativo parametrizado). */
  perfilPreferidoId?: string | null;
};

/** Opciones del destino de logos cuando hay parametrización real; `null` en catálogo libre o ante error. */
async function fetchOpcionesDesdeDestinoParametrizado(): Promise<{
  opciones: PerfilCorporativoScopeOpcion[];
  meta: Record<string, unknown> | null;
  perfilPreferidoId: string | null;
} | null> {
  try {
    const destino = await apiFetch('/api/config/parametrizacion/listar/tenantglobal/logos/destino', {
      method: 'GET',
      useAuth: true,
      logoutOn401: false,
    });
    const data = Array.isArray(destino?.data) ? destino.data : [];
    const meta = (destino?.meta as Record<string, unknown> | undefined) ?? null;
    const opciones = data
      .map((item: Record<string, unknown>) => mapPerfilCorporativoOpcion(item))
      .filter(Boolean) as PerfilCorporativoScopeOpcion[];

    if (!opciones.length) return null;

    const modoParam = String(meta?.modoParametrizacion || '');
    const esCatalogoLibre = modoParam === 'catalogo_perfiles_sin_counter_jerarquia';
    if (esCatalogoLibre) return null;

    const perfilPreferidoRaw = meta?.perfilPreferidoId;
    const perfilPreferidoId =
      String(perfilPreferidoRaw || '').trim()
      || (meta?.corporativoSeResuelveEnServidor === true && opciones.length === 1 ? opciones[0]?.id : null)
      || null;

    return { opciones, meta, perfilPreferidoId };
  } catch {
    return null;
  }
}

/** Alcance tenant del usuario, con respaldo en el usuario guardado. */
export function resolvePerfilCorporativoScopeJwt(
  user: {
    tenantSuperAdminId?: string | null;
    tenantGlobalId?: string | null;
    tenantCorporativoId?: string | null;
    auth?: { tenantScope?: PerfilCorporativoScopeJwt | null };
  } | null | undefined
): PerfilCorporativoScopeJwt {
  const ts = user?.auth?.tenantScope || {};
  let tenantSuperAdminId =
    String(user?.tenantSuperAdminId || ts.tenantSuperAdminId || '').trim() || null;
  let tenantGlobalId = String(user?.tenantGlobalId || ts.tenantGlobalId || '').trim() || null;
  let tenantCorporativoId =
    String(user?.tenantCorporativoId || ts.tenantCorporativoId || '').trim() || null;

  if (!tenantSuperAdminId && !tenantGlobalId && !tenantCorporativoId) {
    try {
      const raw = localStorage.getItem('user');
      if (raw) {
        const u = JSON.parse(raw) as {
          tenantSuperAdminId?: string | null;
          tenantGlobalId?: string | null;
          tenantCorporativoId?: string | null;
          auth?: { tenantScope?: PerfilCorporativoScopeJwt | null };
        };
        const stored = u.auth?.tenantScope || {};
        tenantSuperAdminId =
          String(stored.tenantSuperAdminId ?? u.tenantSuperAdminId ?? '').trim() || null;
        tenantGlobalId = String(stored.tenantGlobalId ?? u.tenantGlobalId ?? '').trim() || null;
        tenantCorporativoId =
          String(stored.tenantCorporativoId ?? u.tenantCorporativoId ?? '').trim() || null;
      }
    } catch {
      // ignore
    }
  }

  return { tenantSuperAdminId, tenantGlobalId, tenantCorporativoId };
}

function mapPerfilCorporativoOpcion(
  item: Record<string, unknown>
): PerfilCorporativoScopeOpcion | null {
  const id = resolvePerfilCorporativoApiId(item);
  if (!id) return null;
  const razonSocial = String(item?.razonSocial || item?.razon_social || '').trim();
  const label = String(item?.label || razonSocial || id).trim();
  return {
    id,
    perfilCorporativoId: id,
    label,
    razonSocial,
    estadoPerfilCorporativo:
      item?.estado === false || item?.estadoPerfilCorporativo === 'DESACTIVADO'
        ? 'DESACTIVADO'
        : 'ACTIVO',
  };
}

/** ID público (iud/UUID) u ObjectId para llamadas API de perfil corporativo. */
export function resolvePerfilCorporativoApiId(
  item: Record<string, unknown> | null | undefined
): string {
  if (!item) return '';
  return resolveApiEntityId(item.perfilCorporativoId ?? item.id ?? item);
}

/** `true` si el registro corresponde al id indicado. */
export function perfilCorporativoCoincideId(
  item: Record<string, unknown>,
  id: string
): boolean {
  const norm = String(id || '').trim();
  if (!norm) return false;
  return resolvePerfilCorporativoApiId(item) === norm;
}

/** Une perfiles desde listarPerfil, logos/destino y perfiles-corporativos (scope JWT). */
export async function colectarTodasOpcionesPerfilCorporativo(): Promise<PerfilCorporativoScopeOpcion[]> {
  const byId = new Map<string, PerfilCorporativoScopeOpcion>();

  const addList = (items: Record<string, unknown>[]) => {
    for (const item of items) {
      const op = mapPerfilCorporativoOpcion(item);
      if (op) byId.set(op.id, op);
    }
  };

  try {
    addList(await fetchPerfilesCorporativosCompletos());
  } catch {
    // ignore
  }

  try {
    const destino = await apiFetch('/api/config/parametrizacion/listar/tenantglobal/logos/destino', {
      method: 'GET',
      useAuth: true,
      logoutOn401: false,
    });
    addList(Array.isArray(destino?.data) ? destino.data : []);
  } catch {
    // ignore
  }

  try {
    const corp = await getPerfilesCorporativosParaCodigo();
    addList(Array.isArray(corp?.data) ? (corp.data as unknown as Record<string, unknown>[]) : []);
  } catch {
    // ignore
  }

  return [...byId.values()].sort((a, b) => a.label.localeCompare(b.label, 'es'));
}

/**
 * Perfiles visibles según JWT:
 * - tenantCorporativoId → perfil del tenant corporativo.
 * - SA/TG con corporativo parametrizado → perfil(es) del destino logos (auto-carga).
 * - Sin parametrización → catálogo completo.
 */
export async function fetchPerfilesCorporativosScopeOpciones(
  scope: PerfilCorporativoScopeJwt = {}
): Promise<PerfilCorporativoScopeResult> {
  const tenantCorporativoId = String(scope.tenantCorporativoId || '').trim();
  const tenantSuperAdminId = String(scope.tenantSuperAdminId || '').trim();
  const tenantGlobalId = String(scope.tenantGlobalId || '').trim();
  const todasOpciones = await colectarTodasOpcionesPerfilCorporativo();

  if (tenantCorporativoId) {
    try {
      const corp = await getPerfilesCorporativosParaCodigo();
      const rows = Array.isArray(corp?.data) ? corp.data : [];
      const opcionesDesdeApi = rows
        .map((p) => mapPerfilCorporativoOpcion(p as unknown as Record<string, unknown>))
        .filter(Boolean) as PerfilCorporativoScopeOpcion[];

      if (opcionesDesdeApi.length) {
        return {
          opciones: opcionesDesdeApi,
          selectorEditable: false,
          modo: 'tenant_corporativo',
          perfilPreferidoId: opcionesDesdeApi.length === 1 ? opcionesDesdeApi[0]?.id : null,
        };
      }
    } catch {
      // fallback
    }

    const destinoSolo = todasOpciones.filter((o) => o.id);
    if (destinoSolo.length >= 1) {
      return {
        opciones: destinoSolo,
        selectorEditable: false,
        modo: 'tenant_corporativo',
        perfilPreferidoId: destinoSolo.length === 1 ? destinoSolo[0]?.id : null,
      };
    }

    return { opciones: [], selectorEditable: false, modo: 'legacy' };
  }

  if ((tenantSuperAdminId || tenantGlobalId) && !tenantCorporativoId) {
    const destinoScope = await fetchOpcionesDesdeDestinoParametrizado();
    if (destinoScope?.opciones.length) {
      const corporativoFijo =
        destinoScope.meta?.corporativoSeResuelveEnServidor === true
        || destinoScope.opciones.length === 1;
      return {
        opciones: destinoScope.opciones,
        selectorEditable: !corporativoFijo && destinoScope.opciones.length > 1,
        modo: 'tenant_corporativo',
        perfilPreferidoId:
          destinoScope.perfilPreferidoId
          || (corporativoFijo ? destinoScope.opciones[0]?.id : null),
      };
    }
  }

  if (!todasOpciones.length) {
    return { opciones: [], selectorEditable: false, modo: 'legacy' };
  }

  return {
    opciones: todasOpciones,
    selectorEditable: todasOpciones.length > 1,
    modo: 'catalogo_completo',
  };
}

/** Perfiles de `listarPerfil`; `[]` ante error. */
export async function fetchPerfilesCorporativosCompletos(): Promise<Record<string, unknown>[]> {
  try {
    const res = await apiFetch('/api/config/parametrizacion/listarPerfil', {
      method: 'GET',
      useAuth: true,
      logoutOn401: false,
    });
    if (Array.isArray(res?.perfiles)) return res.perfiles;
    if (Array.isArray(res?.data)) return res.data;
    return [];
  } catch {
    return [];
  }
}

/** Detalle completo de un perfil (listarPerfil, cache o GET por id). */
export async function fetchPerfilCorporativoDetallePorId(
  id: string,
  cache: Record<string, unknown>[] = []
): Promise<Record<string, unknown> | null> {
  const normId = String(id || '').trim();
  if (!normId || normId === PERFIL_CORPORATIVO_NUEVO_ID) return null;

  const fromCache = cache.find((p) => perfilCorporativoCoincideId(p, normId));
  if (fromCache) return fromCache;

  const perfiles = await fetchPerfilesCorporativosCompletos();
  const fromList = perfiles.find((p) => perfilCorporativoCoincideId(p, normId));
  if (fromList) return fromList;

  try {
    const res = await apiFetch(`/api/config/parametrizacion/perfil/${normId}`, {
      method: 'GET',
      useAuth: true,
      logoutOn401: false,
    });
    if (res?.ok && res?.perfil) return res.perfil as Record<string, unknown>;
  } catch {
    // ignore
  }

  return null;
}

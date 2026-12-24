/**
 * Autorización de formularios de inventario y tarjetas de configuración. Es la única parte con caché de lectura
 * (15 s y petición compartida), que se invalida al escribir.
 */

import { isOpaqueDocumentId, normalizePublicIdForApi } from '@/app/utils/entityPublicId';
import type {
  InventarioConfigTarjeta,
  InventarioConfigTarjetaInput,
  InventarioFormularioRutaOpcion,
  InventarioFormulariosAutorizacionPolicy,
  InventarioJerarquiaSaCounterIndice,
  InventarioTenantGlobalOpcion,
  InventarioTenantSuperAdminOpcion,
} from './inventarioAutorizacionTipos';
import type { UsuarioOption } from '../routesService';
import { apiFetch } from '../api';
import { registrarCacheSesion } from '@/app/services/sesion/cachesSesion';

const tenantSuperAdminIdQuery = (tenantSuperAdminId?: string): string => {
  const ancla = normalizePublicIdForApi(tenantSuperAdminId);
  return ancla && isOpaqueDocumentId(ancla)
    ? `?tenantSuperAdminId=${encodeURIComponent(ancla)}`
    : '';
};

const formulariosAutorizacionOpcionesQuery = (
  tenantSuperAdminId?: string,
  opts?: { soloCatalogo?: boolean },
): string => {
  const params = new URLSearchParams();
  const ancla = normalizePublicIdForApi(tenantSuperAdminId);
  if (ancla && isOpaqueDocumentId(ancla)) {
    params.set('tenantSuperAdminId', ancla);
  }
  if (opts?.soloCatalogo) params.set('soloCatalogo', '1');
  const qs = params.toString();
  return qs ? `?${qs}` : '';
};

const tarjetasConfigQuery = (tenantSuperAdminId?: string): string =>
  tenantSuperAdminIdQuery(tenantSuperAdminId);

const GET_CACHE_TTL_MS = 15_000;

const getCache = new Map<string, { expiresAt: number; value: unknown }>();

const getEnCurso = new Map<string, Promise<unknown>>();

const getConCache = async <T>(key: string, loader: () => Promise<T>): Promise<T> => {
  const cached = getCache.get(key);
  if (cached && cached.expiresAt > Date.now()) return cached.value as T;

  const pendiente = getEnCurso.get(key);
  if (pendiente) return pendiente as Promise<T>;

  const request: Promise<T> = loader()
    .then((value) => {
      // Si la sesión cambió mientras volaba, la respuesta no puede repoblar la cache.
      if (getEnCurso.get(key) !== request) return value;
      getCache.set(key, { expiresAt: Date.now() + GET_CACHE_TTL_MS, value });
      return value;
    })
    .finally(() => {
      if (getEnCurso.get(key) === request) getEnCurso.delete(key);
    });
  getEnCurso.set(key, request);
  return request;
};

const invalidarCacheConfiguracionFormularios = (): void => {
  for (const key of getCache.keys()) {
    if (key.startsWith('formularios-opciones:') || key.startsWith('tarjetas-config:')) {
      getCache.delete(key);
    }
  }
};

/** Operaciones de autorización de formularios y tarjetas. */
export const inventarioAutorizacionApi = {
  async obtenerFormulariosAutorizacionOpciones(
    tenantSuperAdminId?: string,
    opts?: { soloCatalogo?: boolean },
  ): Promise<{
    formularios: InventarioFormularioRutaOpcion[];
    tenantGlobales: InventarioTenantGlobalOpcion[];
    tenantSuperAdmins: InventarioTenantSuperAdminOpcion[];
    saArbolRama: InventarioTenantSuperAdminOpcion[];
    jerarquiaSaCounters: InventarioJerarquiaSaCounterIndice[];
    usuarios: UsuarioOption[];
    policy: InventarioFormulariosAutorizacionPolicy;
    meta?: {
      alcance?: string;
      origenResolucion?: string;
      totalRutasActivas?: number;
      totalFormulariosSubformularios?: number;
      totalMostrados?: number;
      ayuda?: string | null;
      inventarioFormulariosModoAlcance?: string;
      requiereParametrizacionTenantSuperAdmin?: boolean;
      tenantSuperAdminAnclaId?: string | null;
      tenantGlobalJerarquiaOk?: boolean;
      totalTenantGlobalEnRama?: number;
      /** true si el ancla JWT tiene SA+ corporativo en tenantJerarquiaCounter (rama restringida). */
      filtroCorporativoCountersActivo?: boolean;
      formulariosFiltradosPorHerencia?: boolean;
      herenciaVistasVacias?: boolean;
      totalVistasHerenciaRama?: number;
      ejecutorBypassHerencia?: boolean;
      totalSaEnArbolRama?: number;
      totalSaArbolRama?: number;
      totalUsuariosRama?: number;
      jwtTenantSuperAdminCanonicoId?: string | null;
      tenantSuperAdminRolParametrizado?: { id: string; nombre: string } | null;
      rolSesionId?: string | null;
      rolSesionNombre?: string | null;
      resolucionSaOk?: boolean;
      rolParametrizadoCoincideSesion?: boolean;
      jwtSaDesincronizado?: boolean;
      diagnosticoRamaUsuarios?: {
        saIdsEnRama?: string[];
        totalTgEnRama?: number;
        totalCorpEnRama?: number;
        totalRolesEnRama?: number;
        propietariosSa?: Array<{ usuarioId: string; saId: string }>;
        documentosRegisCandidatos?: number;
        rechazadosPorFiltro?: number;
        saAnclaResuelto?: string | null;
      } | null;
    };
  }> {
    const q = formulariosAutorizacionOpcionesQuery(tenantSuperAdminId, opts);
    return getConCache(`formularios-opciones:${q}`, async () => {
      const resp = await apiFetch(`/api/inventario/config/formularios-autorizacion/opciones${q}`, { method: 'GET' });
      const data = resp?.data ?? {};
      return {
        formularios: (data.formularios ?? []) as InventarioFormularioRutaOpcion[],
        tenantGlobales: (data.tenantGlobales ?? []) as InventarioTenantGlobalOpcion[],
        tenantSuperAdmins: (data.tenantSuperAdmins ?? []) as InventarioTenantSuperAdminOpcion[],
        saArbolRama: (data.saArbolRama ?? []) as InventarioTenantSuperAdminOpcion[],
        jerarquiaSaCounters: (data.jerarquiaSaCounters ?? []) as InventarioJerarquiaSaCounterIndice[],
        usuarios: (data.usuarios ?? []) as UsuarioOption[],
        policy: (data.policy ?? {}) as InventarioFormulariosAutorizacionPolicy,
        meta: data.meta,
      };
    });
  },

  async listarTarjetasConfig(tenantSuperAdminId?: string): Promise<InventarioConfigTarjeta[]> {
    const q = tarjetasConfigQuery(tenantSuperAdminId);
    return getConCache(`tarjetas-config:${q}`, async () => {
      const resp = await apiFetch(`/api/inventario/config/tarjetas${q}`, {
        method: 'GET',
      });
      return (resp?.data ?? []) as InventarioConfigTarjeta[];
    });
  },

  async actualizarTarjetaConfig(
    id: string,
    body: InventarioConfigTarjetaInput,
    tenantSuperAdminId?: string,
  ): Promise<InventarioConfigTarjeta> {
    const resp = await apiFetch(
      `/api/inventario/config/tarjetas/${encodeURIComponent(id)}${tarjetasConfigQuery(tenantSuperAdminId)}`,
      { method: 'PUT', body },
    );
    invalidarCacheConfiguracionFormularios();
    return resp?.data as InventarioConfigTarjeta;
  },

  async eliminarTarjetaConfig(id: string, tenantSuperAdminId?: string): Promise<{ id: string; eliminada: boolean }> {
    const resp = await apiFetch(
      `/api/inventario/config/tarjetas/${encodeURIComponent(id)}${tarjetasConfigQuery(tenantSuperAdminId)}`,
      { method: 'DELETE' },
    );
    invalidarCacheConfiguracionFormularios();
    return (resp?.data ?? { id, eliminada: true }) as { id: string; eliminada: boolean };
  },

  async guardarParametrizacionTarjeta(body: {
    rutaIds: string[];
    tenantSuperAdminId: string;
    tarjetaConfig: {
      tab?: string | null;
      moduloPath?: string | null;
      tituloModulo?: string | null;
      descripcionModulo?: string | null;
      iconKey?: string | null;
      orden?: number;
    };
  }): Promise<{ upserted: number }> {
    const resp = await apiFetch('/api/inventario/config/tarjetas/parametrizacion', {
      method: 'PUT',
      body,
    });
    invalidarCacheConfiguracionFormularios();
    return (resp?.data ?? { upserted: 0 }) as { upserted: number };
  },

  async aplicarFormulariosAutorizacion(body: {
    rutaIds: string[];
    tenantIds: string[];
    usuarioIds: string[];
    tenantSuperAdminId?: string;
    /** DIOS: varias ramas SA; valida usuarios contra la union de ramas. */
    tenantSuperAdminIds?: string[];
    tarjetaConfig?: {
      tab?: string | null;
      moduloPath?: string | null;
      tituloModulo?: string | null;
      descripcionModulo?: string | null;
      iconKey?: string | null;
    };
  }): Promise<{ actualizadas: number; resultados: Array<{ rutaId: string; ok: boolean; error?: string }> }> {
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 45_000);
    try {
      const resp = await apiFetch('/api/inventario/config/formularios-autorizacion', {
        method: 'PUT',
        body,
        signal: controller.signal,
      });
      invalidarCacheConfiguracionFormularios();
      return {
        actualizadas: Number(resp?.actualizadas ?? 0),
        resultados: Array.isArray(resp?.resultados) ? resp.resultados : [],
      };
    } catch (error) {
      if (controller.signal.aborted) {
        throw new Error('El guardado continúa tardando más de lo esperado. La interfaz fue liberada; actualiza los datos antes de reintentar.');
      }
      throw error;
    } finally {
      window.clearTimeout(timeoutId);
    }
  },
};

registrarCacheSesion(() => {
  getCache.clear();
  getEnCurso.clear();
});

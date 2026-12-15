import type {
  InventarioApiResult,
  MetodoValuacion,
  MetodosValuacionParametrizacion,
  TipoAjuste,
  EstadoAjuste,
  InventarioFormularioRutaOpcion,
  InventarioConfigTarjeta,
  InventarioConfigTarjetaInput,
  InventarioTenantGlobalOpcion,
  InventarioTenantSuperAdminOpcion,
  InventarioJerarquiaSaCounterIndice,
  InventarioFormulariosAutorizacionPolicy,
  InventarioConfig,
  EstadoOrdenCompraConfig,
  TipoMovimientoEstadoRelacion,
  InventarioComprasConfig,
  TipoEstadoInventarioDominio,
  InventarioProductosConfig,
  InventarioKardexConfig,
  MonedaInventarioConfig,
  InventarioTrmHistorico,
  InventarioTrmHistoricoPayload,
  MonedaCopOption,
  HistorialCicloSecuencia,
  DocumentoSoporteTipoConfig,
  InventarioLibroFiscalConfig,
  InventarioLibroFiscalCatalogoHijo,
  DocumentoRelacionado,
  InventarioTipoMovimiento,
  InventarioTipoUnidadMedida,
  InventarioUnidadMedida,
  InventarioProveedor,
  InventarioTipoProveedor,
  OrdenCompraItemLinea,
  RecepcionOrdenCompraPayload,
  RecepcionOrdenCompraResponse,
  EliminarOrdenCompraResponse,
  RevisionOrdenCompra,
  InventarioOrdenCompra,
  SiguienteNumeroOrdenCompra,
  InventarioSaldo,
  InventarioMovimiento,
  MovimientoPayload,
  BodegaInventario,
  InventarioTipoAjuste,
  InventarioCausalAjuste,
  ComprobanteEntradaAjuste,
  ComprobanteEntradaDetalle,
  AjusteInventario,
  AjustePayload,
  ProveedorStockOpcion,
  StockActualItem,
  InventoryLedgerMovement,
  LedgerByInvoiceResponse,
  InventarioComprobanteContable,
  InventarioComprobantesContablesPage,
  CrearComprobanteContablePayload,
  SiguienteNumeroComprobantePreview
} from '@/app/types/inventario';
export type * from '@/app/types/inventario';
import { apiFetch } from './api';
import type { ApiResponsePayload } from '@/app/utils/apiErrorMessage';
import type { UsuarioOption } from './routesService';
import { isOpaqueDocumentId, normalizePublicIdForApi } from '@/app/utils/entityPublicId';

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

  const request = loader()
    .then((value) => {
      getCache.set(key, { expiresAt: Date.now() + GET_CACHE_TTL_MS, value });
      return value;
    })
    .finally(() => {
      getEnCurso.delete(key);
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

const detalleComprobanteEnCurso = new Map<string, Promise<ComprobanteEntradaDetalle>>();

/** Id público del ajuste (`iud` en API; `_id` en respuestas sin enmascarar). */
export const getAjusteInventarioId = (
  ajuste: Pick<AjusteInventario, '_id' | 'iud'> | null | undefined,
): string => String(ajuste?._id || ajuste?.iud || '').trim();

const buildQuery = (params: Record<string, string | number | undefined | null>): string => {
  const query = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && String(value).trim() !== '') {
      query.set(key, String(value));
    }
  });
  const text = query.toString();
  return text ? `?${text}` : '';
};

/** Respuestas `{ ok, data }`; si `data` no es arreglo, devuelve `[]` para no romper `.length` / `.map` en UI. */
const listaDesdeResp = <T>(resp: unknown): T[] => {
  if (!resp || typeof resp !== 'object') return [];
  const d = (resp as { data?: unknown }).data;
  return Array.isArray(d) ? (d as T[]) : [];
};

const inventarioService = {
  async obtenerConfig(): Promise<InventarioConfig> {
    const resp = await apiFetch('/api/inventario/config', { method: 'GET' });
    return resp?.data as InventarioConfig;
  },

  async obtenerMetodosValuacionOpciones(): Promise<MetodosValuacionParametrizacion> {
    const resp = await apiFetch('/api/inventario/config/metodo-valuacion/opciones', { method: 'GET' });
    return resp?.data as MetodosValuacionParametrizacion;
  },

  async guardarMetodoValuacion(
    metodoValuacion: MetodoValuacion,
    params: { anioFiscal?: number | string | null } = {},
  ): Promise<InventarioConfig> {
    const resp = await apiFetch('/api/inventario/config/metodo-valuacion', {
      method: 'PUT',
      body: {
        metodoValuacion,
        ...(params.anioFiscal != null && params.anioFiscal !== '' ? { anioFiscal: Number(params.anioFiscal) } : {}),
      },
    });
    return resp?.data as InventarioConfig;
  },

  /** @deprecated Preferir guardarMetodoValuacion (PUT). */
  async actualizarMetodoValuacion(metodoValuacion: MetodoValuacion): Promise<InventarioConfig> {
    return this.guardarMetodoValuacion(metodoValuacion);
  },

  async actualizarMonedaInventario(monedaInventario: MonedaInventarioConfig): Promise<InventarioConfig> {
    const resp = await apiFetch('/api/inventario/config/moneda', {
      method: 'PUT',
      body: monedaInventario,
    });
    return resp?.data as InventarioConfig;
  },

  async listarTrmHistorico(): Promise<InventarioTrmHistorico[]> {
    const resp = await apiFetch('/api/inventario/config/trm/historico', { method: 'GET' });
    return (resp?.data ?? []) as InventarioTrmHistorico[];
  },

  async guardarTrmHistorico(payload: InventarioTrmHistoricoPayload): Promise<InventarioTrmHistorico> {
    const resp = await apiFetch('/api/inventario/config/trm/historico', {
      method: 'POST',
      body: payload,
    });
    return resp?.data as InventarioTrmHistorico;
  },

  async listarMonedasCop(): Promise<MonedaCopOption[]> {
    const resp = await apiFetch('/api/monedas/seguridad/listar/monedas', { method: 'GET' });
    const rows = Array.isArray(resp?.monedas) ? resp.monedas : [];
    return rows as MonedaCopOption[];
  },

  async sincronizarMonedasInventory(): Promise<MonedaCopOption[]> {
    const resp = await apiFetch('/api/inventario/config/monedas-inventory/sincronizar', { method: 'PUT' });
    const rows = Array.isArray(resp?.data?.monedas) ? resp.data.monedas : [];
    return rows as MonedaCopOption[];
  },

  async listarEstadosOrdenCompra(): Promise<EstadoOrdenCompraConfig[]> {
    const resp = await apiFetch('/api/inventario/config/compras/estados-orden', { method: 'GET' });
    return (resp?.data ?? []) as EstadoOrdenCompraConfig[];
  },

  async guardarEstadosOrdenCompra(estados: EstadoOrdenCompraConfig[]): Promise<EstadoOrdenCompraConfig[]> {
    const resp = await apiFetch('/api/inventario/config/compras/estados-orden', {
      method: 'PUT',
      body: { estados },
    });
    return (resp?.data ?? []) as EstadoOrdenCompraConfig[];
  },

  async actualizarConfigCompras(compras: InventarioComprasConfig): Promise<InventarioConfig> {
    const resp = await apiFetch('/api/inventario/config/compras', {
      method: 'PUT',
      body: compras,
    });
    return resp?.data as InventarioConfig;
  },

  async listarTiposEstado(
    dominio: TipoEstadoInventarioDominio,
    options: { soloActivos?: boolean } = {},
  ): Promise<EstadoOrdenCompraConfig[]> {
    const resp = await apiFetch(
      `/api/inventario/config/tipos-estado/${dominio}?soloActivos=${options.soloActivos !== false}`,
      { method: 'GET' },
    );
    return (resp?.data ?? []) as EstadoOrdenCompraConfig[];
  },

  async guardarTiposEstado(
    dominio: TipoEstadoInventarioDominio,
    estados: EstadoOrdenCompraConfig[],
  ): Promise<EstadoOrdenCompraConfig[]> {
    const resp = await apiFetch(`/api/inventario/config/tipos-estado/${dominio}`, {
      method: 'PUT',
      body: { estados },
    });
    return (resp?.data ?? []) as EstadoOrdenCompraConfig[];
  },

  async listarEstadosTipoMovimiento(tipoMovimientoId: string): Promise<TipoMovimientoEstadoRelacion[]> {
    const resp = await apiFetch(`/api/inventario/config/tipos-estado-flujo/${encodeURIComponent(tipoMovimientoId)}`, { method: 'GET' });
    return (resp?.data ?? []) as TipoMovimientoEstadoRelacion[];
  },

  async guardarEstadosTipoMovimiento(
    tipoMovimientoId: string,
    relaciones: TipoMovimientoEstadoRelacion[],
  ): Promise<TipoMovimientoEstadoRelacion[]> {
    const resp = await apiFetch(`/api/inventario/config/tipos-estado-flujo/${encodeURIComponent(tipoMovimientoId)}`, {
      method: 'PUT',
      body: { relaciones },
    });
    return (resp?.data ?? []) as TipoMovimientoEstadoRelacion[];
  },

  async actualizarConfigProductos(productos: InventarioProductosConfig): Promise<InventarioConfig> {
    const resp = await apiFetch('/api/inventario/config/productos', {
      method: 'PUT',
      body: productos,
    });
    return resp?.data as InventarioConfig;
  },

  async actualizarConfigKardex(kardex: InventarioKardexConfig): Promise<InventarioConfig> {
    const resp = await apiFetch('/api/inventario/config/kardex', {
      method: 'PUT',
      body: kardex,
    });
    return resp?.data as InventarioConfig;
  },

  async listarDocumentosSoporte(): Promise<DocumentoSoporteTipoConfig[]> {
    const resp = await apiFetch('/api/inventario/config/documentos-soporte', { method: 'GET' });
    return (resp?.data ?? []) as DocumentoSoporteTipoConfig[];
  },

  async guardarDocumentosSoporte(documentos: DocumentoSoporteTipoConfig[]): Promise<DocumentoSoporteTipoConfig[]> {
    const resp = await apiFetch('/api/inventario/config/documentos-soporte', {
      method: 'PUT',
      body: { documentos },
    });
    return (resp?.data ?? []) as DocumentoSoporteTipoConfig[];
  },

  async cerrarCicloSecuenciaDocumentoSoporte(codigo: string): Promise<{
    codigo: string;
    cicloCerrado: number;
    cicloActual: number;
    consecutivoInicioCiclo: number;
    siguiente: number;
    siguienteFormateado: string;
    historial: HistorialCicloSecuencia;
    config: DocumentoSoporteTipoConfig | null;
  }> {
    const resp = await apiFetch('/api/inventario/config/documentos-soporte/cerrar-ciclo', {
      method: 'POST',
      body: { codigo },
    });
    return resp?.data as {
      codigo: string;
      cicloCerrado: number;
      cicloActual: number;
      consecutivoInicioCiclo: number;
      siguiente: number;
      siguienteFormateado: string;
      historial: HistorialCicloSecuencia;
      config: DocumentoSoporteTipoConfig | null;
    };
  },

  async registrarEmisionesManualesVinculadas(payload: {
    codigo: string;
    desdeSecuencia?: number;
    hastaSecuencia?: number;
    reservarSiguiente?: boolean;
  }): Promise<{
    codigo: string;
    documentoSoporteConfigId: string;
    desde: number;
    hasta: number;
    creados: number;
    vinculados: number;
    ocupados: number;
    omitidos: number;
    registros: Array<{
      id: string;
      secuencia: number;
      numero: string;
      estado: string;
      documentoSoporteConfigId: string;
      omitido?: boolean;
    }>;
    reservaSiguiente: {
      id: string;
      secuencia: number;
      numero: string;
      estado: string;
      documentoSoporteConfigId: string;
    } | null;
  }> {
    const resp = await apiFetch('/api/inventario/config/documentos-soporte/registrar-emision-manual', {
      method: 'POST',
      body: payload,
    });
    return resp?.data as {
      codigo: string;
      documentoSoporteConfigId: string;
      desde: number;
      hasta: number;
      creados: number;
      vinculados: number;
      ocupados: number;
      omitidos: number;
      registros: Array<{
        id: string;
        secuencia: number;
        numero: string;
        estado: string;
        documentoSoporteConfigId: string;
        omitido?: boolean;
      }>;
      reservaSiguiente: {
        id: string;
        secuencia: number;
        numero: string;
        estado: string;
        documentoSoporteConfigId: string;
      } | null;
    };
  },

  async sincronizarSecuenciaDocumentoSoporte(codigo: string): Promise<{
    codigo: string;
    prefijo: string;
    padding: number;
    maxUsado: number;
    siguiente: number;
    siguienteFormateado: string;
    recepcionesConsultadas: string;
  }> {
    const resp = await apiFetch('/api/inventario/config/documentos-soporte/sincronizar-secuencia', {
      method: 'POST',
      body: { codigo },
    });
    return resp?.data as {
      codigo: string;
      prefijo: string;
      padding: number;
      maxUsado: number;
      siguiente: number;
      siguienteFormateado: string;
      recepcionesConsultadas: string;
    };
  },

  async listarTiposLibroFiscalCatalogo(): Promise<InventarioLibroFiscalCatalogoHijo[]> {
    const resp = await apiFetch('/api/inventario/config/libros-fiscales/catalogos/tipos-libro', { method: 'GET' });
    return (resp?.data ?? []) as InventarioLibroFiscalCatalogoHijo[];
  },

  async guardarTiposLibroFiscalCatalogo(tipos: InventarioLibroFiscalCatalogoHijo[]): Promise<InventarioLibroFiscalCatalogoHijo[]> {
    const resp = await apiFetch('/api/inventario/config/libros-fiscales/catalogos/tipos-libro', {
      method: 'PUT',
      body: { tipos },
    });
    return (resp?.data ?? []) as InventarioLibroFiscalCatalogoHijo[];
  },

  async listarPeriodicidadesLibroFiscalCatalogo(): Promise<InventarioLibroFiscalCatalogoHijo[]> {
    const resp = await apiFetch('/api/inventario/config/libros-fiscales/catalogos/periodicidades', { method: 'GET' });
    return (resp?.data ?? []) as InventarioLibroFiscalCatalogoHijo[];
  },

  async guardarPeriodicidadesLibroFiscalCatalogo(periodicidades: InventarioLibroFiscalCatalogoHijo[]): Promise<InventarioLibroFiscalCatalogoHijo[]> {
    const resp = await apiFetch('/api/inventario/config/libros-fiscales/catalogos/periodicidades', {
      method: 'PUT',
      body: { periodicidades },
    });
    return (resp?.data ?? []) as InventarioLibroFiscalCatalogoHijo[];
  },

  async listarLibrosFiscales(): Promise<InventarioLibroFiscalConfig[]> {
    const resp = await apiFetch('/api/inventario/config/libros-fiscales', { method: 'GET' });
    return (resp?.data ?? []) as InventarioLibroFiscalConfig[];
  },

  async guardarLibrosFiscales(libros: InventarioLibroFiscalConfig[]): Promise<InventarioLibroFiscalConfig[]> {
    const resp = await apiFetch('/api/inventario/config/libros-fiscales', {
      method: 'PUT',
      body: { libros },
    });
    return (resp?.data ?? []) as InventarioLibroFiscalConfig[];
  },

  async listarPeriodicidadesLibroFiscal(libroFiscalConfigId: string): Promise<InventarioLibroFiscalCatalogoHijo[]> {
    const resp = await apiFetch(`/api/inventario/config/libros-fiscales/${encodeURIComponent(libroFiscalConfigId)}/periodicidades`, { method: 'GET' });
    return (resp?.data ?? []) as InventarioLibroFiscalCatalogoHijo[];
  },

  async guardarPeriodicidadesLibroFiscal(libroFiscalConfigId: string, periodicidades: InventarioLibroFiscalCatalogoHijo[]): Promise<InventarioLibroFiscalCatalogoHijo[]> {
    const resp = await apiFetch(`/api/inventario/config/libros-fiscales/${encodeURIComponent(libroFiscalConfigId)}/periodicidades`, {
      method: 'PUT',
      body: { periodicidades },
    });
    return (resp?.data ?? []) as InventarioLibroFiscalCatalogoHijo[];
  },

  async listarFormatosLibroFiscal(libroFiscalConfigId: string): Promise<InventarioLibroFiscalCatalogoHijo[]> {
    const resp = await apiFetch(`/api/inventario/config/libros-fiscales/${encodeURIComponent(libroFiscalConfigId)}/formatos`, { method: 'GET' });
    return (resp?.data ?? []) as InventarioLibroFiscalCatalogoHijo[];
  },

  async guardarFormatosLibroFiscal(libroFiscalConfigId: string, formatos: InventarioLibroFiscalCatalogoHijo[]): Promise<InventarioLibroFiscalCatalogoHijo[]> {
    const resp = await apiFetch(`/api/inventario/config/libros-fiscales/${encodeURIComponent(libroFiscalConfigId)}/formatos`, {
      method: 'PUT',
      body: { formatos },
    });
    return (resp?.data ?? []) as InventarioLibroFiscalCatalogoHijo[];
  },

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

  /**
   * POST /api/inventario/periodos/cerrar
   * Parámetros: periodo YYYY-MM. Respuesta: periodosCerrados (arreglo).
   * Errores: propaga el del cliente HTTP (400, 401, 403, 404, 409, 500, 503 y red); sin caché ni reintento.
   * Lo usan: presentation/pages/admin/components/hooks/useConfigFicales.ts y hooks/useInventario.ts (vía props).
   */
  async cerrarPeriodo(periodo: string): Promise<string[]> {
    const resp = await apiFetch('/api/inventario/periodos/cerrar', {
      method: 'POST',
      body: { periodo },
    });
    return (resp?.periodosCerrados ?? []) as string[];
  },

  /**
   * GET /api/inventario/stock
   * Parámetros: sku y bodega. Respuesta: data (saldo).
   * Errores: propaga el del cliente HTTP (401, 403, 500 y red); sin caché.
   * Lo usan: NO EXISTE consumidor.
   */
  async obtenerStock(params: { sku: string; bodega: string }): Promise<InventarioSaldo> {
    const resp = await apiFetch(`/api/inventario/stock${buildQuery(params)}`, { method: 'GET' });
    return resp?.data as InventarioSaldo;
  },

  /**
   * GET /api/inventario/kardex
   * Parámetros: sku?, bodega?, page, limit. Respuesta: { data, total }.
   * Errores: propaga el del cliente HTTP (401, 403, 500 y red); sin caché.
   * Lo usan: hooks/useInventario.ts.
   */
  async listarKardexPaginado(params: { sku?: string; bodega?: string; page: number; limit: number }): Promise<{ data: InventarioMovimiento[]; total: number }> {
    const resp = await apiFetch(`/api/inventario/kardex${buildQuery(params)}`, { method: 'GET' });
    const data = (resp?.data ?? []) as InventarioMovimiento[];
    return { data, total: Number(resp?.total ?? data.length) };
  },

  /**
   * GET /api/inventario/kardex
   * Parámetros: sku?, bodega?, limit?. Respuesta: data (arreglo).
   * Errores: propaga el del cliente HTTP (401, 403, 500 y red); sin caché.
   * Lo usan: hooks/useInventario.ts.
   */
  async listarKardex(params: { sku?: string; bodega?: string; limit?: number }): Promise<InventarioMovimiento[]> {
    const resp = await apiFetch(`/api/inventario/kardex${buildQuery(params)}`, { method: 'GET' });
    return (resp?.data ?? []) as InventarioMovimiento[];
  },

  async exportarKardexExcel(params: { sku?: string; bodega?: string; desde?: string; hasta?: string }): Promise<void> {
    const response = await apiFetch(
      `/api/inventario/reportes/exportar/kardex${buildQuery(params)}`,
      { method: 'GET', responseType: 'raw' },
    ) as Response;
    if (!response.ok) {
      let msg = 'No se pudo exportar el kardex.';
      try {
        const json = await response.json();
        if (typeof json?.msg === 'string') msg = json.msg;
      } catch {
        // ignore
      }
      throw new Error(msg);
    }
    const blob = await response.blob();
    const skuLabel = String(params.sku || 'todos').trim().toUpperCase();
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `kardex-${skuLabel}.xlsx`;
    link.click();
    URL.revokeObjectURL(url);
  },

  /**
   * GET /api/inventario/ledger/by-invoice/{invoiceId}
   * Parámetros: invoiceId. Respuesta: data (movimientos y documento).
   * Errores: propaga 400, 401, 403, 500 y red; sin caché.
   * Lo usan: hooks/inventario/useConciliacionLedger.ts.
   */
  async obtenerLedgerPorInvoice(invoiceId: string): Promise<LedgerByInvoiceResponse> {
    const resp = await apiFetch(`/api/inventario/ledger/by-invoice/${encodeURIComponent(invoiceId)}`, { method: 'GET' });
    return resp?.data as LedgerByInvoiceResponse;
  },

  async listarComprobantesContables(
    params: { page?: number; limit?: number; q?: string } = {},
  ): Promise<InventarioComprobantesContablesPage> {
    const resp = await apiFetch(
      `/api/inventario/config/comprobantes-contables${buildQuery(params)}`,
      { method: 'GET' },
    );
    return {
      data: Array.isArray(resp?.data) ? resp.data as InventarioComprobanteContable[] : [],
      total: Number(resp?.total || 0),
      page: Number(resp?.page || params.page || 1),
      limit: Number(resp?.limit || params.limit || 20),
    };
  },

  async previewSiguienteNumeroComprobante(codigo: string): Promise<SiguienteNumeroComprobantePreview> {
    const resp = await apiFetch(
      `/api/inventario/config/comprobantes-contables/siguiente-numero${buildQuery({ codigo })}`,
      { method: 'GET' }
    );
    return resp?.data as SiguienteNumeroComprobantePreview;
  },

  async crearComprobanteContable(payload: CrearComprobanteContablePayload): Promise<InventoryLedgerMovement> {
    const resp = await apiFetch('/api/inventario/config/comprobantes-contables', {
      method: 'POST',
      body: payload,
    });
    return resp?.data as InventoryLedgerMovement;
  },

  /**
   * POST /api/inventario/movimientos/entrada
   * Parámetros: MovimientoPayload. Respuesta: data (movimiento).
   * Errores: propaga el del cliente HTTP (400, 401, 403, 404, 409, 500, 503 y red); sin caché ni reintento.
   * Lo usan: hooks/useInventario.ts (vía services/inventario/inventarioMovimientosService.ts).
   */
  async registrarEntrada(payload: MovimientoPayload): Promise<InventarioMovimiento> {
    const resp = await apiFetch('/api/inventario/movimientos/entrada', { method: 'POST', body: payload });
    return resp?.data as InventarioMovimiento;
  },

  /**
   * POST /api/inventario/movimientos/salida
   * Parámetros: MovimientoPayload. Respuesta: data (movimiento).
   * Errores: propaga el del cliente HTTP (400, 401, 403, 404, 409, 500, 503 y red); sin caché ni reintento.
   * Lo usan: hooks/useInventario.ts (vía services/inventario/inventarioMovimientosService.ts).
   */
  async registrarSalida(payload: MovimientoPayload): Promise<InventarioMovimiento> {
    const resp = await apiFetch('/api/inventario/movimientos/salida', { method: 'POST', body: payload });
    return resp?.data as InventarioMovimiento;
  },

  /**
   * POST /api/inventario/movimientos/reversion/{id}
   * Parámetros: id y documentoRelacionado?. Respuesta: data (movimiento).
   * Errores: propaga el del cliente HTTP (400, 401, 403, 404, 409, 500, 503 y red); sin caché ni reintento.
   * Lo usan: NO EXISTE consumidor.
   */
  async registrarReversion(id: string, documentoRelacionado?: DocumentoRelacionado): Promise<InventarioMovimiento> {
    const resp = await apiFetch(`/api/inventario/movimientos/reversion/${id}`, {
      method: 'POST',
      body: documentoRelacionado ? { documentoRelacionado } : {},
    });
    return resp?.data as InventarioMovimiento;
  },

  /**
   * Endpoint: GET /api/inventario/tipos-movimiento
   * Parámetros: naturaleza opcional (query)
   * Respuesta: InventarioTipoMovimiento[]
   * Errores: propaga el de apiFetch (mensaje con status); lo traduce quien llama. Caché: NO EXISTE.
   * La usan: NO EXISTE consumidor
   */
  async listarTiposMovimiento(params: { naturaleza?: 'ENTRADA' | 'SALIDA' } = {}): Promise<InventarioTipoMovimiento[]> {
    const resp = await apiFetch(`/api/inventario/tipos-movimiento${buildQuery(params)}`, { method: 'GET' });
    return (resp?.data ?? []) as InventarioTipoMovimiento[];
  },

  /**
   * Endpoint: GET /api/inventario/tipos-movimiento/admin
   * Parámetros: ninguno
   * Respuesta: InventarioTipoMovimiento[]
   * Errores: propaga el de apiFetch (mensaje con status); lo traduce quien llama. Caché: NO EXISTE.
   * La usan: hooks/useInventario, hooks/inventario/useCausalAjusteForm, hooks/inventario/useCausalesAjusteCatalogo, components/hooks/useInventarioEstadoOrdenCompraConfigModal
   */
  async listarTiposMovimientoAdmin(): Promise<InventarioTipoMovimiento[]> {
    const resp = await apiFetch('/api/inventario/tipos-movimiento/admin', { method: 'GET' });
    return (resp?.data ?? []) as InventarioTipoMovimiento[];
  },

  /**
   * Endpoint: POST /api/inventario/tipos-movimiento
   * Parámetros: codigo, nombre, naturaleza, descripcion, estado
   * Respuesta: InventarioTipoMovimiento
   * Errores: propaga el de apiFetch (mensaje con status); lo traduce quien llama. Caché: NO EXISTE.
   * La usan: hooks/useInventario
   */
  async crearTipoMovimiento(payload: Omit<InventarioTipoMovimiento, '_id'>): Promise<InventarioTipoMovimiento> {
    const resp = await apiFetch('/api/inventario/tipos-movimiento', { method: 'POST', body: payload });
    return resp?.data as InventarioTipoMovimiento;
  },

  /**
   * Endpoint: PUT /api/inventario/tipos-movimiento/{id}
   * Parámetros: id (ruta) y campos
   * Respuesta: InventarioTipoMovimiento
   * Errores: propaga el de apiFetch (mensaje con status); lo traduce quien llama. Caché: NO EXISTE.
   * La usan: hooks/useInventario
   */
  async actualizarTipoMovimiento(
    id: string,
    payload: Partial<Omit<InventarioTipoMovimiento, '_id'>>
  ): Promise<InventarioTipoMovimiento> {
    const resp = await apiFetch(`/api/inventario/tipos-movimiento/${id}`, { method: 'PUT', body: payload });
    return resp?.data as InventarioTipoMovimiento;
  },

  /**
   * Endpoint: DELETE /api/inventario/tipos-movimiento/{id}
   * Parámetros: id (ruta)
   * Respuesta: void
   * Errores: propaga el de apiFetch (mensaje con status); lo traduce quien llama. Caché: NO EXISTE.
   * La usan: hooks/useInventario
   */
  async eliminarTipoMovimiento(id: string): Promise<void> {
    await apiFetch(`/api/inventario/tipos-movimiento/${id}`, { method: 'DELETE' });
  },

  /**
   * Endpoint: GET /api/inventario/unidades-medida
   * Parámetros: ninguno
   * Respuesta: InventarioUnidadMedida[] (activas)
   * Errores: propaga el de apiFetch (mensaje con status); lo traduce quien llama. Caché: NO EXISTE.
   * La usan: hooks/useGestionProductos
   */
  async listarUnidadesMedida(): Promise<InventarioUnidadMedida[]> {
    const resp = await apiFetch('/api/inventario/unidades-medida', { method: 'GET' });
    return (resp?.data ?? []) as InventarioUnidadMedida[];
  },

  /**
   * Endpoint: GET /api/inventario/unidades-medida/admin
   * Parámetros: ninguno
   * Respuesta: InventarioUnidadMedida[] (todas)
   * Errores: propaga el de apiFetch (mensaje con status); lo traduce quien llama. Caché: NO EXISTE.
   * La usan: hooks/useInventario
   */
  async listarUnidadesMedidaAdmin(): Promise<InventarioUnidadMedida[]> {
    const resp = await apiFetch('/api/inventario/unidades-medida/admin', { method: 'GET' });
    return (resp?.data ?? []) as InventarioUnidadMedida[];
  },

  /**
   * Endpoint: GET /api/inventario/tipos-unidad-medida/admin (usa la variante de administración)
   * Parámetros: ninguno
   * Respuesta: InventarioTipoUnidadMedida[]
   * Errores: propaga el de apiFetch (mensaje con status); lo traduce quien llama. Caché: NO EXISTE.
   * La usan: hooks/useInventario
   */
  async listarTiposUnidadMedida(): Promise<InventarioTipoUnidadMedida[]> {
    const resp = await apiFetch('/api/inventario/tipos-unidad-medida/admin', { method: 'GET' });
    return (resp?.data ?? []) as InventarioTipoUnidadMedida[];
  },

  /**
   * Endpoint: POST /api/inventario/tipos-unidad-medida
   * Parámetros: codigo, nombre, descripcion
   * Respuesta: InventarioTipoUnidadMedida
   * Errores: propaga el de apiFetch (mensaje con status); lo traduce quien llama. Caché: NO EXISTE.
   * La usan: hooks/useInventario
   */
  async crearTipoUnidadMedida(payload: {
    codigo?: string;
    nombre: string;
    descripcion?: string;
  }): Promise<InventarioTipoUnidadMedida> {
    const resp = await apiFetch('/api/inventario/tipos-unidad-medida', { method: 'POST', body: payload });
    return resp?.data as InventarioTipoUnidadMedida;
  },

  /**
   * Endpoint: POST /api/inventario/unidades-medida
   * Parámetros: unidad sin _id
   * Respuesta: InventarioUnidadMedida
   * Errores: propaga el de apiFetch (mensaje con status); lo traduce quien llama. Caché: NO EXISTE.
   * La usan: hooks/useInventario
   */
  async crearUnidadMedida(payload: Omit<InventarioUnidadMedida, '_id'>): Promise<InventarioUnidadMedida> {
    const resp = await apiFetch('/api/inventario/unidades-medida', { method: 'POST', body: payload });
    return resp?.data as InventarioUnidadMedida;
  },

  /**
   * Endpoint: PUT /api/inventario/unidades-medida/{id}
   * Parámetros: id (ruta) y campos
   * Respuesta: InventarioUnidadMedida
   * Errores: propaga el de apiFetch (mensaje con status); lo traduce quien llama. Caché: NO EXISTE.
   * La usan: hooks/useInventario (guardar e inactivar)
   */
  async actualizarUnidadMedida(
    id: string,
    payload: Partial<Omit<InventarioUnidadMedida, '_id'>>
  ): Promise<InventarioUnidadMedida> {
    const resp = await apiFetch(`/api/inventario/unidades-medida/${id}`, { method: 'PUT', body: payload });
    return resp?.data as InventarioUnidadMedida;
  },

  /**
   * Endpoint: DELETE /api/inventario/unidades-medida/{id}
   * Parámetros: id (ruta)
   * Respuesta: void
   * Errores: propaga el de apiFetch (mensaje con status); lo traduce quien llama. Caché: NO EXISTE.
   * La usan: hooks/useInventario
   */
  async eliminarUnidadMedida(id: string): Promise<void> {
    await apiFetch(`/api/inventario/unidades-medida/${id}`, { method: 'DELETE' });
  },

  /**
   * Endpoint: GET /api/inventario/compras/proveedores
   * Parámetros: ninguno
   * Respuesta: InventarioProveedor[] (activos, sin paginar)
   * Errores: propaga el del cliente HTTP (401, 403, 404, 500, 503 y red); sin reintento. Caché: NO EXISTE.
   * La usan: hooks/useInventario.ts, presentation/pages/admin/components/hooks/useInventarioOrdenComprasTab.ts, presentation/pages/admin/Proveedores.tsx (directo desde el componente), ParametrizacionContable/hooks/useReglasContablesParametrizacion.ts y services/compras/catalogosDevolucionService.ts
   */
  async listarProveedoresCompra(): Promise<InventarioProveedor[]> {
    const resp = await apiFetch('/api/inventario/compras/proveedores', { method: 'GET' });
    return listaDesdeResp<InventarioProveedor>(resp);
  },

  /**
   * Responsabilidades fiscales DIAN (Lista 48 del RUT) asignadas al proveedor.
   * Endpoint: GET /api/inventario/compras/proveedores/{id}/responsabilidades
   * Parámetros: proveedorId (ruta, codificado)
   * Respuesta: Array<{ responsabilidadCodigo, nombre }>
   * Errores: propaga el del cliente HTTP (401, 403, 404, 500, 503 y red); sin reintento. Caché: NO EXISTE.
   * La usan: presentation/pages/admin/components/hooks/useInventarioProveedorModal.ts y presentation/pages/admin/components/ProveedorResponsabilidadesModal.tsx (directo desde el componente)
   */
  async listarResponsabilidadesProveedor(
    proveedorId: string
  ): Promise<Array<{ responsabilidadCodigo: string; nombre: string }>> {
    const resp = await apiFetch(
      `/api/inventario/compras/proveedores/${encodeURIComponent(proveedorId)}/responsabilidades`,
      { method: 'GET' }
    );
    return (resp?.data ?? []) as Array<{ responsabilidadCodigo: string; nombre: string }>;
  },

  /**
   * Reemplaza el set de responsabilidades fiscales DIAN del proveedor (códigos del catálogo).
   * Endpoint: PUT /api/inventario/compras/proveedores/{id}/responsabilidades
   * Parámetros: proveedorId (ruta) y responsabilidades (cuerpo)
   * Respuesta: { msg }
   * Errores: propaga el del cliente HTTP (400, 401, 403, 404, 409, 500, 503 y red); sin reintento. Caché: NO EXISTE.
   * La usan: presentation/pages/admin/components/ProveedorResponsabilidadesModal.tsx (directo desde el componente)
   */
  async guardarResponsabilidadesProveedor(
    proveedorId: string,
    responsabilidades: string[]
  ): Promise<{ msg?: string }> {
    const resp = await apiFetch(
      `/api/inventario/compras/proveedores/${encodeURIComponent(proveedorId)}/responsabilidades`,
      { method: 'PUT', body: { responsabilidades } }
    );
    return { msg: resp?.msg };
  },

  /**
   * Endpoint: GET /api/inventario/compras/proveedores/tipos
   * Parámetros: ninguno
   * Respuesta: InventarioTipoProveedor[]
   * Errores: propaga el del cliente HTTP (401, 403, 404, 500, 503 y red); sin reintento. Caché: NO EXISTE.
   * La usan: presentation/pages/admin/components/hooks/useInventarioProveedorModal.ts y services/compras/catalogosDevolucionService.ts
   */
  async listarTiposProveedor(): Promise<InventarioTipoProveedor[]> {
    const resp = await apiFetch('/api/inventario/compras/proveedores/tipos', { method: 'GET' });
    return (resp?.data ?? []) as InventarioTipoProveedor[];
  },

  /**
   * Endpoint: POST /api/inventario/compras/proveedores/tipos
   * Parámetros: payload { codigo?, nombre, descripcion? }
   * Respuesta: InventarioTipoProveedor
   * Errores: propaga el del cliente HTTP (400, 401, 403, 404, 409, 500, 503 y red); sin reintento. Caché: NO EXISTE.
   * La usan: presentation/pages/admin/components/hooks/useInventarioProveedorModal.ts
   */
  async crearTipoProveedor(payload: {
    codigo?: string;
    nombre: string;
    descripcion?: string;
  }): Promise<InventarioTipoProveedor> {
    const resp = await apiFetch('/api/inventario/compras/proveedores/tipos', { method: 'POST', body: payload });
    return resp?.data as InventarioTipoProveedor;
  },

  /**
   * Endpoint: PUT /api/inventario/compras/proveedores/tipos/{id}
   * Parámetros: id (ruta) y payload parcial
   * Respuesta: InventarioTipoProveedor
   * Errores: propaga el del cliente HTTP (400, 401, 403, 404, 409, 500, 503 y red); sin reintento. Caché: NO EXISTE.
   * La usan: presentation/pages/admin/components/hooks/useInventarioProveedorModal.ts
   */
  async actualizarTipoProveedor(
    id: string,
    payload: Partial<Pick<InventarioTipoProveedor, 'codigo' | 'nombre' | 'descripcion' | 'estado'>>
  ): Promise<InventarioTipoProveedor> {
    const resp = await apiFetch(`/api/inventario/compras/proveedores/tipos/${id}`, { method: 'PUT', body: payload });
    return resp?.data as InventarioTipoProveedor;
  },

  /**
   * Endpoint: DELETE /api/inventario/compras/proveedores/tipos/{id}
   * Parámetros: id (ruta)
   * Respuesta: void
   * Errores: propaga el del cliente HTTP (400, 401, 403, 404, 409, 500, 503 y red); sin reintento. Caché: NO EXISTE.
   * La usan: presentation/pages/admin/components/hooks/useInventarioProveedorModal.ts
   */
  async eliminarTipoProveedor(id: string): Promise<void> {
    await apiFetch(`/api/inventario/compras/proveedores/tipos/${id}`, { method: 'DELETE' });
  },

  /**
   * GET /api/inventario/compras/ordenes?page&limit — una página de órdenes con el total.
   * Endpoint: GET /api/inventario/compras/ordenes?page&limit&sku
   * Parámetros: page, limit, sku?
   * Respuesta: { data: InventarioOrdenCompra[], total }
   * Errores: propaga el del cliente HTTP (401, 403, 404, 500, 503 y red); sin reintento. Caché: NO EXISTE.
   * La usan: presentation/pages/admin/components/hooks/useInventarioOrdenComprasTab.ts
   */
  async listarOrdenesCompraPaginado(params: { page: number; limit: number; sku?: string }): Promise<{ data: InventarioOrdenCompra[]; total: number }> {
    const resp = await apiFetch(`/api/inventario/compras/ordenes${buildQuery(params)}`, { method: 'GET' });
    const data = (resp?.data ?? []) as InventarioOrdenCompra[];
    return { data, total: Number(resp?.total ?? data.length) };
  },

  /**
   * TODAS las órdenes (para selectores y validaciones), recorriendo las páginas hasta completar el total: sin truncar en silencio.
   * Endpoint: GET /api/inventario/compras/ordenes?page&limit=100 (en cascada hasta completar el total)
   * Parámetros: ninguno
   * Respuesta: InventarioOrdenCompra[] completas
   * Errores: propaga el del cliente HTTP (401, 403, 404, 500, 503 y red); sin reintento. Caché: NO EXISTE.
   * La usan: hooks/useInventario.ts y presentation/pages/admin/components/hooks/useInventarioOrdenComprasTab.ts
   */
  async listarOrdenesCompraCompletas(): Promise<InventarioOrdenCompra[]> {
    const todas: InventarioOrdenCompra[] = [];
    for (let page = 1; ; page += 1) {
      const respuesta = await this.listarOrdenesCompraPaginado({ page, limit: 100 });
      todas.push(...respuesta.data);
      if (!respuesta.data.length || todas.length >= respuesta.total) return todas;
    }
  },

  /**
   * Endpoint: GET /api/inventario/compras/ordenes
   * Parámetros: limit?, sku?
   * Respuesta: InventarioOrdenCompra[] (sin paginar)
   * Errores: propaga el del cliente HTTP (401, 403, 404, 500, 503 y red); sin reintento. Caché: NO EXISTE.
   * La usan: NO EXISTE: ningún hook ni componente la usa hoy
   */
  async listarOrdenesCompra(params: { limit?: number; sku?: string } = {}): Promise<InventarioOrdenCompra[]> {
    const resp = await apiFetch(`/api/inventario/compras/ordenes${buildQuery(params)}`, { method: 'GET' });
    return listaDesdeResp<InventarioOrdenCompra>(resp);
  },

  /**
   * GET /api/inventario/compras/ordenes/:id/revision — revisión de solo lectura: proveedor de la orden vs kardex.
   * Endpoint: GET /api/inventario/compras/ordenes/{id}/revision
   * Parámetros: id (ruta)
   * Respuesta: RevisionOrdenCompra
   * Errores: propaga el del cliente HTTP (401, 403, 404, 500, 503 y red); sin reintento. Caché: NO EXISTE.
   * La usan: NO EXISTE: ningún hook ni componente la usa hoy
   */
  async revisarOrdenCompra(id: string): Promise<RevisionOrdenCompra> {
    const resp = await apiFetch(`/api/inventario/compras/ordenes/${id}/revision`, { method: 'GET' });
    return resp?.data as RevisionOrdenCompra;
  },

  /**
   * POST /api/inventario/compras/ordenes/:id/sincronizar-proveedor — sin cuerpo: no cambia datos ni proveedor.
   * Devuelve la revisión y el backend emite el refresco de stock, movimientos y comprobantes.
   * Endpoint: POST /api/inventario/compras/ordenes/{id}/sincronizar-proveedor
   * Parámetros: id (ruta), sin cuerpo
   * Respuesta: RevisionOrdenCompra
   * Errores: propaga el del cliente HTTP (400, 401, 403, 404, 409, 500, 503 y red); sin reintento. Caché: NO EXISTE.
   * La usan: NO EXISTE: ningún hook ni componente la usa hoy
   */
  async sincronizarProveedorOrdenCompra(id: string): Promise<RevisionOrdenCompra> {
    const resp = await apiFetch(`/api/inventario/compras/ordenes/${id}/sincronizar-proveedor`, { method: 'POST' });
    return resp?.data as RevisionOrdenCompra;
  },

  /**
   * GET /api/inventario/compras/movimientos/:movimientoId/revision — misma revisión desde un movimiento de kardex.
   * Endpoint: GET /api/inventario/compras/movimientos/{movimientoId}/revision
   * Parámetros: movimientoId (ruta)
   * Respuesta: RevisionOrdenCompra
   * Errores: propaga el del cliente HTTP (401, 403, 404, 500, 503 y red); sin reintento. Caché: NO EXISTE.
   * La usan: NO EXISTE: ningún hook ni componente la usa hoy
   */
  async revisarMovimientoCompra(movimientoId: string): Promise<RevisionOrdenCompra> {
    const resp = await apiFetch(`/api/inventario/compras/movimientos/${movimientoId}/revision`, { method: 'GET' });
    return resp?.data as RevisionOrdenCompra;
  },

  /**
   * GET /api/inventario/compras/ordenes/:id
   * Endpoint: GET /api/inventario/compras/ordenes/{id}
   * Parámetros: id (ruta)
   * Respuesta: InventarioOrdenCompra con tarifa vigente por línea
   * Errores: propaga el del cliente HTTP (401, 403, 404, 500, 503 y red); sin reintento. Caché: NO EXISTE.
   * La usan: hooks/useInventario.ts, presentation/pages/admin/components/InventarioComprobanteEntradaParamModal.tsx y presentation/pages/admin/components/InventarioOrdenCompraDetallesModal.tsx (directo desde los componentes)
   */
  async obtenerOrdenCompra(id: string): Promise<InventarioOrdenCompra> {
    const resp = await apiFetch(`/api/inventario/compras/ordenes/${id}`, { method: 'GET' });
    return resp?.data as InventarioOrdenCompra;
  },

  /**
   * GET /api/inventario/compras/ordenes/:id/conciliacion
   * Endpoint: GET /api/inventario/compras/ordenes/{id}/conciliacion
   * Parámetros: id (ruta)
   * Respuesta: reporte de conciliación (sin tipar)
   * Errores: propaga el del cliente HTTP (401, 403, 404, 500, 503 y red); sin reintento. Caché: NO EXISTE.
   * La usan: NO EXISTE: ningún hook ni componente la usa hoy
   */
  async obtenerConciliacionOrdenCompra(id: string): Promise<unknown> {
    const resp = await apiFetch(`/api/inventario/compras/ordenes/${id}/conciliacion`, { method: 'GET' });
    return resp?.data;
  },

  /**
   * Endpoint: GET /api/inventario/compras/ordenes/siguiente-numero
   * Parámetros: ninguno
   * Respuesta: { year, secuencial, numeroOrden } (vista previa, no reserva)
   * Errores: propaga el del cliente HTTP (401, 403, 404, 500, 503 y red); sin reintento. Caché: NO EXISTE.
   * La usan: presentation/pages/admin/components/hooks/useInventarioOrdenCompraModal.ts
   */
  async obtenerSiguienteNumeroOrdenCompra(): Promise<SiguienteNumeroOrdenCompra> {
    const resp = await apiFetch('/api/inventario/compras/ordenes/siguiente-numero', { method: 'GET' });
    return resp?.data as SiguienteNumeroOrdenCompra;
  },

  /**
   * Endpoint: POST /api/inventario/compras/ordenes
   * Parámetros: payload de la orden (proveedor, concepto, remisión o factura, items)
   * Respuesta: InventarioOrdenCompra
   * Errores: propaga el del cliente HTTP (400, 401, 403, 404, 409, 500, 503 y red); sin reintento. Caché: NO EXISTE.
   * La usan: presentation/pages/admin/components/hooks/useInventarioOrdenCompraModal.ts
   */
  async crearOrdenCompra(payload: {
    numeroRemision?: string;
    numeroFacturaElectronico?: string;
    concepto: string;
    justificacion?: string;
    proveedor: { id?: string; nombre: string; nit: string };
    items: OrdenCompraItemLinea[];
  }): Promise<InventarioOrdenCompra> {
    const resp = await apiFetch('/api/inventario/compras/ordenes', { method: 'POST', body: payload });
    return resp?.data as InventarioOrdenCompra;
  },

  /**
   * Endpoint: POST /api/inventario/compras/ordenes/importar-json
   * Parámetros: archivo (multipart, campo archivo)
   * Respuesta: { total, ordenes }
   * Errores: propaga el del cliente HTTP (400, 401, 403, 409, 413, 500, 503 y red). Caché: NO EXISTE.
   * La usan: presentation/pages/admin/components/hooks/useInventarioOrdenCompraModal.ts
   */
  async importarOrdenesCompraJson(archivo: File): Promise<{
    total: number;
    ordenes: InventarioOrdenCompra[];
  }> {
    const formData = new FormData();
    formData.append('archivo', archivo);
    const resp = await apiFetch('/api/inventario/compras/ordenes/importar-json', {
      method: 'POST',
      body: formData,
    });
    return {
      total: Number(resp?.total || 0),
      ordenes: Array.isArray(resp?.ordenes) ? resp.ordenes as InventarioOrdenCompra[] : [],
    };
  },

  /**
   * Endpoint: GET /api/inventario/compras/ordenes/importar-json/plantilla?formato
   * Parámetros: formato xlsx o json
   * Respuesta: void (descarga el archivo en el navegador)
   * Errores: lanza Error con el msg del servidor si la respuesta no es ok (400, 401, 403, 500). Caché: NO EXISTE.
   * La usan: presentation/pages/admin/components/hooks/useInventarioOrdenCompraModal.ts
   */
  async descargarPlantillaImportacionOrdenes(formato: 'xlsx' | 'json'): Promise<void> {
    const response = await apiFetch(
      `/api/inventario/compras/ordenes/importar-json/plantilla?formato=${formato}`,
      { method: 'GET', responseType: 'raw' },
    ) as Response;
    if (!response.ok) {
      let msg = 'No se pudo descargar la plantilla.';
      try {
        const json = await response.json();
        if (typeof json?.msg === 'string') msg = json.msg;
      } catch {
        // ignore
      }
      throw new Error(msg);
    }
    const blob = await response.blob();
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `plantilla-ordenes-compra.${formato}`;
    link.click();
    URL.revokeObjectURL(url);
  },

  /**
   * Endpoint: PUT /api/inventario/compras/ordenes/{id}
   * Parámetros: id (ruta) y payload con justificacion
   * Respuesta: InventarioOrdenCompra
   * Errores: propaga el del cliente HTTP (400, 401, 403, 404, 409, 500, 503 y red); sin reintento. Caché: NO EXISTE.
   * La usan: presentation/pages/admin/components/hooks/useInventarioOrdenCompraModal.ts
   */
  async actualizarOrdenCompra(
    id: string,
    payload: {
      numeroRemision?: string;
      numeroFacturaElectronico?: string;
      justificacion: string;
      proveedor: { id?: string; nombre: string; nit: string };
      items: OrdenCompraItemLinea[];
    }
  ): Promise<InventarioOrdenCompra> {
    const resp = await apiFetch(`/api/inventario/compras/ordenes/${id}`, { method: 'PUT', body: payload });
    return resp?.data as InventarioOrdenCompra;
  },

  /**
   * Endpoint: POST /api/inventario/compras/ordenes/{id}/confirmar
   * Parámetros: id (ruta)
   * Respuesta: { orden, comprobanteContable }
   * Errores: propaga el del cliente HTTP (400, 401, 403, 404, 409, 500, 503 y red); sin reintento. Caché: NO EXISTE.
   * La usan: presentation/pages/admin/components/InventarioOrdenCompraDetallesModal.tsx (directo desde el componente)
   */
  async confirmarOrdenCompra(id: string): Promise<{
    orden: InventarioOrdenCompra;
    comprobanteContable: {
      numero: string;
      tipo: string;
      documentoSoporteId?: string | null;
      comprobanteId: string;
      totalMovimientos: number;
    };
  }> {
    const resp = await apiFetch(`/api/inventario/compras/ordenes/${id}/confirmar`, { method: 'POST' });
    return resp?.data as {
      orden: InventarioOrdenCompra;
      comprobanteContable: {
        numero: string;
        tipo: string;
        documentoSoporteId?: string | null;
        comprobanteId: string;
        totalMovimientos: number;
      };
    };
  },

  /**
   * Endpoint: DELETE /api/inventario/compras/ordenes/{id}
   * Parámetros: id (ruta) y cuerpo { justificacion, confirmarCasoOmiso? }
   * Respuesta: EliminarOrdenCompraResponse
   * Errores: propaga el del cliente HTTP (400, 401, 403, 404, 409, 500, 503 y red); sin reintento. Caché: NO EXISTE.
   * La usan: presentation/pages/admin/components/hooks/useInventarioOrdenComprasTab.ts
   */
  async eliminarOrdenCompra(id: string, payload: { justificacion: string; confirmarCasoOmiso?: boolean }): Promise<EliminarOrdenCompraResponse> {
    const resp = await apiFetch(`/api/inventario/compras/ordenes/${id}`, { method: 'DELETE', body: payload });
    return resp?.data as EliminarOrdenCompraResponse;
  },

  /**
   * Endpoint: POST /api/inventario/compras/ordenes/{id}/recepciones
   * Parámetros: id de la orden (ruta) y payload del comprobante
   * Respuesta: RecepcionOrdenCompraResponse
   * Errores: propaga el del cliente HTTP (400, 401, 403, 404, 409, 500, 503 y red); sin reintento. Caché: NO EXISTE.
   * La usan: presentation/pages/admin/components/InventarioComprobanteEntradaParamModal.tsx (directo desde el componente) y services/inventario/inventarioMovimientosService.ts
   */
  async registrarRecepcionOrdenCompra(
    id: string,
    payload: RecepcionOrdenCompraPayload
  ): Promise<RecepcionOrdenCompraResponse> {
    const resp = await apiFetch(`/api/inventario/compras/ordenes/${id}/recepciones`, { method: 'POST', body: payload });
    return resp?.data as RecepcionOrdenCompraResponse;
  },

  /**
   * Endpoint: POST /api/inventario/compras/recepciones/{recepcionId}/confirmar
   * Parámetros: recepcionId (ruta) y cuerpo opcional (el backend lo ignora: /confirmar nunca mueve kardex)
   * Respuesta: RecepcionOrdenCompraResponse con msg del servidor
   * Errores: propaga el del cliente HTTP (400, 401, 403, 404, 409, 500, 503 y red); sin reintento. Caché: NO EXISTE.
   * La usan: hooks/useInventario.ts y presentation/pages/admin/components/InventarioComprobanteEntradaModal.tsx (directo desde el componente)
   */
  async confirmarRecepcionOrdenCompra(
    recepcionId: string,
    payload: { estado?: boolean; confirmar?: boolean; aplicarKardex?: boolean } = {}
  ): Promise<RecepcionOrdenCompraResponse> {
    const resp = await apiFetch(`/api/inventario/compras/recepciones/${recepcionId}/confirmar`, {
      method: 'POST',
      body: payload,
    });
    const data = (resp?.data || {}) as RecepcionOrdenCompraResponse;
    return {
      ...data,
      aplicoKardex: data.aplicoKardex,
      msg: typeof resp?.msg === 'string' ? resp.msg : data.msg,
    };
  },

  /**
   * Endpoint: POST /api/inventario/compras/recepciones/{recepcionId}/kardex
   * Parámetros: recepcionId (ruta)
   * Respuesta: RecepcionOrdenCompraResponse con msg del servidor (mueve stock y ledger)
   * Errores: propaga el del cliente HTTP (400, 401, 403, 404, 409, 500, 503 y red); sin reintento. Caché: NO EXISTE.
   * La usan: services/inventario/inventarioMovimientosService.ts
   */
  async registrarKardexRecepcionOrdenCompra(
    recepcionId: string,
    payload: { estado?: boolean; confirmar?: boolean; aplicarKardex?: boolean } = {}
  ): Promise<RecepcionOrdenCompraResponse> {
    const resp = await apiFetch(`/api/inventario/compras/recepciones/${recepcionId}/kardex`, {
      method: 'POST',
      body: payload,
    });
    const data = (resp?.data || {}) as RecepcionOrdenCompraResponse;
    return { ...data, msg: typeof resp?.msg === 'string' ? resp.msg : data.msg };
  },

  /**
   * Endpoint: POST /api/inventario/compras/recepciones/{recepcionId}/anular
   * Parámetros: recepcionId (ruta) y justificacion (cuerpo, mínimo 5 caracteres)
   * Respuesta: RecepcionOrdenCompraResponse
   * Errores: propaga el del cliente HTTP (400, 401, 403, 404, 409, 500, 503 y red); sin reintento. Caché: NO EXISTE.
   * La usan: presentation/pages/admin/components/hooks/useInventarioComprobanteEntradaVistaModal.ts y presentation/pages/admin/components/InventarioComprobanteEntradaModal.tsx (directo desde el componente)
   */
  async anularRecepcionOrdenCompra(
    recepcionId: string,
    justificacion: string
  ): Promise<RecepcionOrdenCompraResponse> {
    const resp = await apiFetch(`/api/inventario/compras/recepciones/${recepcionId}/anular`, {
      method: 'POST',
      body: { justificacion },
    });
    return (resp?.data || {}) as RecepcionOrdenCompraResponse;
  },

  /**
   * Endpoint: POST /api/inventario/compras/proveedores
   * Parámetros: payload del proveedor (nombre, nit y opcionales)
   * Respuesta: InventarioProveedor
   * Errores: propaga el del cliente HTTP (400, 401, 403, 500, 503 y red); un NIT repetido llega como 400. Caché: NO EXISTE.
   * La usan: hooks/useInventario.ts y presentation/pages/admin/Proveedores.tsx (directo desde el componente)
   */
  async crearProveedorCompra(payload: {
    nombre: string;
    nit: string;
    correo?: string;
    telefono?: string;
    direccion?: string;
    aplicaIva?: boolean;
    tipoProveedorId?: string;
    paisId?: string;
    departamentoId?: string;
    ciudadId?: string;
    /** Códigos DIAN (Lista 48). El backend los persiste en la misma transacción. Vacío/ausente = sin cambios. */
    responsabilidadesFiscales?: string[];
  }): Promise<InventarioProveedor> {
    const resp = await apiFetch('/api/inventario/compras/proveedores', { method: 'POST', body: payload });
    return resp?.data as InventarioProveedor;
  },

  /**
   * Endpoint: PUT /api/inventario/compras/recepciones/{recepcionId}
   * Parámetros: recepcionId (ruta) y payload { items }
   * Respuesta: RecepcionOrdenCompraResponse
   * Errores: propaga el del cliente HTTP (400, 401, 403, 404, 409, 500, 503 y red); sin reintento. Caché: NO EXISTE.
   * La usan: presentation/pages/admin/components/hooks/useInventarioComprobanteEntradaVistaModal.ts
   */
  async actualizarComprobanteEntradaPendiente(
    recepcionId: string,
    payload: { items: Array<{ ordenItemIndex?: number | null; sku: string; cantidadRecibida: number }> },
  ): Promise<RecepcionOrdenCompraResponse> {
    const resp = await apiFetch(`/api/inventario/compras/recepciones/${encodeURIComponent(recepcionId)}`, {
      method: 'PUT',
      body: payload,
    });
    return (resp?.data || {}) as RecepcionOrdenCompraResponse;
  },

  /**
   * Endpoint: PUT /api/inventario/compras/proveedores/{id}
   * Parámetros: id (ruta) y payload del proveedor
   * Respuesta: InventarioProveedor
   * Errores: propaga el del cliente HTTP (400, 401, 403, 404, 500, 503 y red). Caché: NO EXISTE.
   * La usan: presentation/pages/admin/components/hooks/useInventarioOrdenComprasTab.ts y presentation/pages/admin/Proveedores.tsx (directo desde el componente)
   */
  async actualizarProveedorCompra(id: string, payload: {
    nombre: string; nit: string; correo?: string; telefono?: string; direccion?: string;
    aplicaIva?: boolean; tipoProveedorId?: string; paisId?: string; departamentoId?: string; ciudadId?: string;
    /** Códigos DIAN (Lista 48). El backend los persiste en la misma transacción. Vacío/ausente = sin cambios. */
    responsabilidadesFiscales?: string[];
  }): Promise<InventarioProveedor> {
    const resp = await apiFetch(`/api/inventario/compras/proveedores/${id}`, { method: 'PUT', body: payload });
    return resp?.data as InventarioProveedor;
  },

  /**
   * Endpoint: DELETE /api/inventario/compras/proveedores/{id}
   * Parámetros: id (ruta)
   * Respuesta: void (borrado lógico)
   * Errores: propaga el del cliente HTTP (400, 401, 403, 404, 500, 503 y red). Caché: NO EXISTE.
   * La usan: presentation/pages/admin/components/hooks/useInventarioOrdenComprasTab.ts y presentation/pages/admin/Proveedores.tsx (directo desde el componente)
   */
  async eliminarProveedorCompra(id: string): Promise<void> {
    await apiFetch(`/api/inventario/compras/proveedores/${id}`, { method: 'DELETE' });
  },

  /**
   * Endpoint: GET /api/inventario/bodegas
   * Parámetros: ninguno
   * Respuesta: BodegaInventario[] (activas e inactivas)
   * Errores: propaga el de apiFetch (mensaje con status); lo traduce quien llama. Caché: NO EXISTE.
   * La usan: hooks/useInventario (carga inicial y evento de socket "bodegas")
   */
  async listarBodegas(): Promise<BodegaInventario[]> {
    const resp = await apiFetch('/api/inventario/bodegas', { method: 'GET' });
    return (resp?.data ?? []) as BodegaInventario[];
  },

  /**
   * Endpoint: POST /api/inventario/bodegas
   * Parámetros: nombre, descripcion, departamentoId, ciudadId, municipiosSubnodo
   * Respuesta: BodegaInventario
   * Errores: propaga el de apiFetch (mensaje con status); lo traduce quien llama. Caché: NO EXISTE.
   * La usan: hooks/useInventario
   */
  async crearBodega(payload: {
    nombre: string;
    descripcion?: string;
    departamentoId?: string;
    ciudadId?: string;
    municipiosSubnodo?: Array<{ ciudadId: string; nombre: string }>;
  }): Promise<BodegaInventario> {
    const resp = await apiFetch('/api/inventario/bodegas', { method: 'POST', body: payload });
    return resp?.data as BodegaInventario;
  },

  /**
   * Endpoint: PUT /api/inventario/bodegas/{id}
   * Parámetros: id (ruta) y campos a cambiar
   * Respuesta: BodegaInventario
   * Errores: propaga el de apiFetch (mensaje con status); lo traduce quien llama. Caché: NO EXISTE.
   * La usan: hooks/useInventario
   */
  async actualizarBodega(
    id: string,
    payload: {
      nombre?: string;
      descripcion?: string;
      departamentoId?: string;
      ciudadId?: string;
      municipiosSubnodo?: Array<{ ciudadId: string; nombre: string }>;
      estado?: boolean;
    }
  ): Promise<BodegaInventario> {
    const resp = await apiFetch(`/api/inventario/bodegas/${id}`, { method: 'PUT', body: payload });
    return resp?.data as BodegaInventario;
  },

  /**
   * Endpoint: DELETE /api/inventario/bodegas/{id}
   * Parámetros: id (ruta, codificado)
   * Respuesta: void
   * Errores: propaga el de apiFetch (mensaje con status); lo traduce quien llama. Caché: NO EXISTE.
   * La usan: hooks/useInventario
   */
  async eliminarBodega(id: string): Promise<void> {
    await apiFetch(`/api/inventario/bodegas/${encodeURIComponent(id)}`, { method: 'DELETE' });
  },

  /**
   * GET /api/inventario/ajustes/comprobantes-entrada
   * Parámetros: limit?. Respuesta: data (arreglo).
   * Errores: propaga el del cliente HTTP (401, 403, 500 y red); sin caché.
   * Lo usan: hooks/inventario/useComprobantesEntradaAjuste.ts.
   */
  async listarComprobantesEntradaAjustes(limit?: number): Promise<ComprobanteEntradaAjuste[]> {
    const resp = await apiFetch(`/api/inventario/ajustes/comprobantes-entrada${buildQuery({ limit })}`, { method: 'GET' });
    return (resp?.data ?? []) as ComprobanteEntradaAjuste[];
  },

  /**
   * Comprobantes aprobados con kardex confirmado y stock disponible (salidas / traslados).
   * Endpoint: GET /api/inventario/compras/comprobantes-entrada?limit
   * Parámetros: limit? (no envía page)
   * Respuesta: ComprobanteEntradaAjuste[]
   * Errores: propaga el del cliente HTTP (401, 403, 404, 500, 503 y red); sin reintento. Caché: NO EXISTE.
   * La usan: hooks/useInventario.ts (varias recargas: carga inicial, eventos de socket y tras cada escritura) y hooks/compras/useDevolucionesCompra.ts
   */
  async listarComprobantesEntradaMovimientos(limit?: number): Promise<ComprobanteEntradaAjuste[]> {
    const resp = await apiFetch(`/api/inventario/compras/comprobantes-entrada${buildQuery({ limit })}`, { method: 'GET' });
    return (resp?.data ?? []) as ComprobanteEntradaAjuste[];
  },

  /**
   * Endpoint: GET /api/inventario/compras/recepciones/{recepcionId}/detalle
   * Parámetros: recepcionId (ruta, codificado)
   * Respuesta: ComprobanteEntradaDetalle
   * Errores: propaga el del cliente HTTP (401, 403, 404, 500, 503 y red); sin reintento. Caché: solo comparte la petición en curso del mismo id (sin caché posterior).
   * La usan: hooks/useInventario.ts, hooks/compras/useDevolucionesCompra.ts, presentation/pages/admin/components/hooks/useInventarioComprobanteEntradaVistaModal.ts y presentation/pages/admin/components/InventarioReporteKardexModal.tsx (directo desde el componente)
   */
  async obtenerDetalleComprobanteEntrada(recepcionId: string): Promise<ComprobanteEntradaDetalle> {
    const id = String(recepcionId || '').trim();
    const existente = detalleComprobanteEnCurso.get(id);
    if (existente) return existente;

    const solicitud = apiFetch(`/api/inventario/compras/recepciones/${encodeURIComponent(id)}/detalle`, {
      method: 'GET',
    }).then((resp) => resp?.data as ComprobanteEntradaDetalle);
    detalleComprobanteEnCurso.set(id, solicitud);
    try {
      return await solicitud;
    } finally {
      if (detalleComprobanteEnCurso.get(id) === solicitud) detalleComprobanteEnCurso.delete(id);
    }
  },

  /**
   * POST /api/inventario/movimientos/traslado
   * Parámetros: sku, bodegas, cantidad y documentoRelacionado. Respuesta: { salida, entrada }.
   * Errores: propaga el del cliente HTTP (400, 401, 403, 404, 409, 500, 503 y red); sin caché ni reintento.
   * Lo usan: hooks/useInventario.ts (vía services/inventario/inventarioMovimientosService.ts).
   */
  async registrarTraslado(payload: {
    sku: string;
    bodegaOrigen: string;
    bodegaDestino: string;
    cantidad: number;
    tipoMovimientoConfigId?: string;
    motivo?: string;
    documentoRelacionado?: { tipo: string; numero: string };
  }): Promise<{ salida: InventarioMovimiento; entrada: InventarioMovimiento }> {
    const resp = await apiFetch('/api/inventario/movimientos/traslado', { method: 'POST', body: payload });
    return resp?.data as { salida: InventarioMovimiento; entrada: InventarioMovimiento };
  },

  /**
   * Endpoint: GET /api/inventario/ajustes/tipos
   * Parámetros: ninguno
   * Respuesta: InventarioTipoAjuste[] (solo activos)
   * Errores: propaga el de apiFetch (mensaje con status); lo traduce quien llama. Caché: NO EXISTE.
   * La usan: solo listarTodosTiposAjuste
   */
  async listarTiposAjuste(): Promise<InventarioTipoAjuste[]> {
    const resp = await apiFetch('/api/inventario/ajustes/tipos', { method: 'GET' });
    return (resp?.data ?? []) as InventarioTipoAjuste[];
  },

  /**
   * Endpoint: GET /api/inventario/ajustes/tipos/admin
   * Parámetros: ninguno
   * Respuesta: InventarioTipoAjuste[] (activos e inactivos)
   * Errores: propaga el de apiFetch (mensaje con status); lo traduce quien llama. Caché: NO EXISTE.
   * La usan: hooks/inventario/useTipoAjusteSelect, hooks/inventario/useTiposAjusteCatalogo, components/InventarioAjustesTab (llamada directa, pendiente de mover)
   */
  async listarTiposAjusteAdmin(): Promise<InventarioTipoAjuste[]> {
    const resp = await apiFetch('/api/inventario/ajustes/tipos/admin', { method: 'GET' });
    return (resp?.data ?? []) as InventarioTipoAjuste[];
  },

  /**
   * Endpoint: GET /api/inventario/ajustes/tipos y GET /api/inventario/ajustes/tipos/admin en paralelo
   * Parámetros: ninguno
   * Respuesta: unión por código ordenada por nombre; solo falla si fallan ambas
   * Errores: propaga el de apiFetch (mensaje con status); lo traduce quien llama. Caché: NO EXISTE.
   * La usan: NO EXISTE consumidor
   */
  async listarTodosTiposAjuste(): Promise<InventarioTipoAjuste[]> {
    const resultados = await Promise.allSettled([
      this.listarTiposAjuste(),
      this.listarTiposAjusteAdmin(),
    ]);
    const exitosos = resultados
      .filter((resultado): resultado is PromiseFulfilledResult<InventarioTipoAjuste[]> =>
        resultado.status === 'fulfilled')
      .flatMap((resultado) => resultado.value);

    if (exitosos.length === 0) {
      const rechazado = resultados.find(
        (resultado): resultado is PromiseRejectedResult => resultado.status === 'rejected',
      );
      throw rechazado?.reason ?? new Error('No se pudieron cargar los tipos de ajuste.');
    }

    const porCodigo = new Map<string, InventarioTipoAjuste>();
    for (const tipo of exitosos) {
      const codigo = String(tipo?.codigo || '').trim().toUpperCase();
      if (!codigo) continue;
      porCodigo.set(codigo, { ...porCodigo.get(codigo), ...tipo, codigo });
    }
    return [...porCodigo.values()].sort((a, b) =>
      String(a.nombre || a.codigo).localeCompare(String(b.nombre || b.codigo), 'es'),
    );
  },

  /**
   * Endpoint: POST /api/inventario/ajustes/tipos
   * Parámetros: codigo, nombre, direccion, descripcion, estado
   * Respuesta: { data, msg }
   * Errores: propaga el de apiFetch (mensaje con status); lo traduce quien llama. Caché: NO EXISTE.
   * La usan: hooks/inventario/useTipoAjusteForm
   */
  async crearTipoAjuste(payload: {
    codigo?: string;
    nombre: string;
    direccion: TipoAjuste;
    descripcion?: string;
    tipoMovimientoId?: string;
    estado?: boolean;
  }): Promise<InventarioApiResult<InventarioTipoAjuste>> {
    const resp = await apiFetch('/api/inventario/ajustes/tipos', { method: 'POST', body: payload }) as ApiResponsePayload<InventarioTipoAjuste>;
    return { data: resp.data as InventarioTipoAjuste, msg: resp.msg };
  },

  /**
   * Endpoint: PUT /api/inventario/ajustes/tipos/{codigo}
   * Parámetros: codigo (ruta) y campos a cambiar
   * Respuesta: { data, msg }
   * Errores: propaga el de apiFetch (mensaje con status); lo traduce quien llama. Caché: NO EXISTE.
   * La usan: hooks/inventario/useTipoAjusteForm
   */
  async actualizarTipoAjuste(
    codigo: string,
    payload: {
      nombre?: string;
      direccion?: TipoAjuste;
      descripcion?: string;
      tipoMovimientoId?: string;
      estado?: boolean;
    }
  ): Promise<InventarioApiResult<InventarioTipoAjuste>> {
    const resp = await apiFetch(`/api/inventario/ajustes/tipos/${encodeURIComponent(codigo)}`, {
      method: 'PUT',
      body: payload,
    }) as ApiResponsePayload<InventarioTipoAjuste>;
    return { data: resp.data as InventarioTipoAjuste, msg: resp.msg };
  },

  /**
   * Endpoint: DELETE /api/inventario/ajustes/tipos/{codigo}
   * Parámetros: codigo (ruta)
   * Respuesta: { data: { codigo }, msg }
   * Errores: propaga el de apiFetch (mensaje con status); lo traduce quien llama. Caché: NO EXISTE.
   * La usan: hooks/inventario/useTiposAjusteCatalogo
   */
  async eliminarTipoAjuste(codigo: string): Promise<InventarioApiResult<{ codigo: string }>> {
    const resp = await apiFetch(`/api/inventario/ajustes/tipos/${encodeURIComponent(codigo)}`, {
      method: 'DELETE',
    }) as ApiResponsePayload<{ codigo: string }>;
    return { data: resp.data as { codigo: string }, msg: resp.msg };
  },

  /**
   * Endpoint: GET /api/inventario/ajustes/causales
   * Parámetros: ninguno
   * Respuesta: InventarioCausalAjuste[] (solo activas)
   * Errores: propaga el de apiFetch (mensaje con status); lo traduce quien llama. Caché: NO EXISTE.
   * La usan: hooks/inventario/useCausalAjusteSelect, hooks/useInventario, components/hooks/useInventarioEstadoOrdenCompraConfigModal
   */
  async listarCausalesAjuste(): Promise<InventarioCausalAjuste[]> {
    const resp = await apiFetch('/api/inventario/ajustes/causales', { method: 'GET' });
    return (resp?.data ?? []) as InventarioCausalAjuste[];
  },

  /**
   * Endpoint: GET /api/inventario/ajustes/causales/admin
   * Parámetros: ninguno
   * Respuesta: InventarioCausalAjuste[] (todas)
   * Errores: propaga el de apiFetch (mensaje con status); lo traduce quien llama. Caché: NO EXISTE.
   * La usan: hooks/inventario/useCausalesAjusteCatalogo, components/hooks/useInventarioEstadoOrdenCompraConfigModal
   */
  async listarCausalesAjusteAdmin(): Promise<InventarioCausalAjuste[]> {
    const resp = await apiFetch('/api/inventario/ajustes/causales/admin', { method: 'GET' });
    return (resp?.data ?? []) as InventarioCausalAjuste[];
  },

  /**
   * Endpoint: POST /api/inventario/ajustes/causales
   * Parámetros: codigo, nombre, descripcion, tipoMovimientoId (obligatorio en el backend, ausente del tipo TS), estado
   * Respuesta: { data, msg }
   * Errores: propaga el de apiFetch (mensaje con status); lo traduce quien llama. Caché: NO EXISTE.
   * La usan: hooks/inventario/useCausalAjusteForm
   */
  async crearCausalAjuste(payload: {
    tipoMovimientoId?: string;
    codigo?: string;
    nombre: string;
    descripcion?: string;
    estado?: boolean;
  }): Promise<InventarioApiResult<InventarioCausalAjuste>> {
    const resp = await apiFetch('/api/inventario/ajustes/causales', { method: 'POST', body: payload }) as ApiResponsePayload<InventarioCausalAjuste>;
    return { data: resp.data as InventarioCausalAjuste, msg: resp.msg };
  },

  /**
   * Endpoint: PUT /api/inventario/ajustes/causales/{codigo}
   * Parámetros: codigo (ruta) y campos a cambiar
   * Respuesta: { data, msg }
   * Errores: propaga el de apiFetch (mensaje con status); lo traduce quien llama. Caché: NO EXISTE.
   * La usan: hooks/inventario/useCausalAjusteForm
   */
  async actualizarCausalAjuste(
    codigo: string,
    payload: {
      tipoMovimientoId?: string;
      nombre?: string;
      descripcion?: string;
      estado?: boolean;
    }
  ): Promise<InventarioApiResult<InventarioCausalAjuste>> {
    const resp = await apiFetch(`/api/inventario/ajustes/causales/${encodeURIComponent(codigo)}`, {
      method: 'PUT',
      body: payload,
    }) as ApiResponsePayload<InventarioCausalAjuste>;
    return { data: resp.data as InventarioCausalAjuste, msg: resp.msg };
  },

  /**
   * Endpoint: DELETE /api/inventario/ajustes/causales/{codigo}
   * Parámetros: codigo (ruta)
   * Respuesta: { data: { codigo }, msg }
   * Errores: propaga el de apiFetch (mensaje con status); lo traduce quien llama. Caché: NO EXISTE.
   * La usan: hooks/inventario/useCausalesAjusteCatalogo
   */
  async eliminarCausalAjuste(codigo: string): Promise<InventarioApiResult<{ codigo: string }>> {
    const resp = await apiFetch(`/api/inventario/ajustes/causales/${encodeURIComponent(codigo)}`, {
      method: 'DELETE',
    }) as ApiResponsePayload<{ codigo: string }>;
    return { data: resp.data as { codigo: string }, msg: resp.msg };
  },

  /**
   * GET /api/inventario/ajustes
   * Parámetros: estado?, sku?. Respuesta: data (arreglo).
   * Errores: propaga el del cliente HTTP (401, 403, 500 y red); sin caché.
   * Lo usan: NO EXISTE consumidor.
   */
  async listarAjustes(params: { estado?: EstadoAjuste | ''; sku?: string } = {}): Promise<AjusteInventario[]> {
    const resp = await apiFetch(`/api/inventario/ajustes${buildQuery(params)}`, { method: 'GET' });
    return (resp?.data ?? []) as AjusteInventario[];
  },

  /**
   * GET /api/inventario/ajustes
   * Parámetros: estado?, sku?, page, limit. Respuesta: { data, total, pendientes }.
   * Errores: propaga el del cliente HTTP (401, 403, 500 y red); sin caché.
   * Lo usan: hooks/inventario/useAjustesPaginados.ts.
   */
  async listarAjustesPaginado(params: { estado?: EstadoAjuste | ''; sku?: string; page: number; limit: number }): Promise<{ data: AjusteInventario[]; total: number; pendientes: number }> {
    const resp = await apiFetch(`/api/inventario/ajustes${buildQuery(params)}`, { method: 'GET' });
    const data = (resp?.data ?? []) as AjusteInventario[];
    return { data, total: Number(resp?.total ?? data.length), pendientes: Number(resp?.resumen?.pendientes ?? 0) };
  },

  /**
   * POST /api/inventario/ajustes
   * Parámetros: AjustePayload. Respuesta: { data, msg }.
   * Errores: propaga el del cliente HTTP (400, 401, 403, 404, 409, 500, 503 y red); sin caché ni reintento.
   * Lo usan: hooks/useInventario.ts.
   */
  async solicitarAjuste(payload: AjustePayload): Promise<InventarioApiResult<AjusteInventario>> {
    const resp = await apiFetch('/api/inventario/ajustes', { method: 'POST', body: payload }) as ApiResponsePayload<AjusteInventario>;
    return { data: resp.data as AjusteInventario, msg: resp.msg };
  },

  /**
   * POST /api/inventario/ajustes/{id}/aprobar
   * Parámetros: id. Respuesta: { data, msg }.
   * Errores: propaga el del cliente HTTP (400, 401, 403, 404, 409, 500, 503 y red); sin caché ni reintento.
   * Lo usan: hooks/useInventario.ts.
   */
  async aprobarAjuste(id: string): Promise<InventarioApiResult<AjusteInventario>> {
    const resp = await apiFetch(`/api/inventario/ajustes/${id}/aprobar`, { method: 'POST' }) as ApiResponsePayload<AjusteInventario>;
    return { data: resp.data as AjusteInventario, msg: resp.msg };
  },

  /**
   * POST /api/inventario/ajustes/{id}/rechazar
   * Parámetros: id y motivoRechazo. Respuesta: { data, msg }.
   * Errores: propaga el del cliente HTTP (400, 401, 403, 404, 409, 500, 503 y red); sin caché ni reintento.
   * Lo usan: hooks/useInventario.ts.
   */
  async rechazarAjuste(id: string, motivoRechazo: string): Promise<InventarioApiResult<AjusteInventario>> {
    const resp = await apiFetch(`/api/inventario/ajustes/${id}/rechazar`, {
      method: 'POST',
      body: { motivoRechazo },
    }) as ApiResponsePayload<AjusteInventario>;
    return { data: resp.data as AjusteInventario, msg: resp.msg };
  },

  async stockActual(params?: { bodega?: string; sku?: string; proveedorId?: string }): Promise<StockActualItem[]> {
    const resp = await apiFetch(
      `/api/inventario/reportes/stock-actual${buildQuery({
        bodega: params?.bodega,
        sku: params?.sku,
        proveedorId: params?.proveedorId,
      })}`,
      { method: 'GET' },
    );
    return (resp?.data ?? []) as StockActualItem[];
  },

  /** Proveedores presentes en el stock actual, para poblar el filtro de la tabla. */
  async proveedoresStockActual(params?: { bodega?: string; sku?: string }): Promise<ProveedorStockOpcion[]> {
    const resp = await apiFetch(
      `/api/inventario/reportes/stock-actual/proveedores${buildQuery({ bodega: params?.bodega, sku: params?.sku })}`,
      { method: 'GET' },
    );
    return (resp?.data ?? []) as ProveedorStockOpcion[];
  },
};

export default inventarioService;

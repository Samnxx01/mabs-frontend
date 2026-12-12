/** @module Ramas de Tenant SuperAdmin: sus tenant globales, usuarios, tarjetas guardadas y la seleccion asociada. */
import { useCallback, useState } from 'react';
import { toast } from 'react-toastify';
import inventarioService, { type InventarioConfigTarjeta, type InventarioJerarquiaSaCounterIndice, type InventarioTenantGlobalOpcion, type InventarioTenantSuperAdminOpcion } from '@/app/services/inventarioService';
import type { UsuarioOption } from '@/app/services/routesService';
import { normalizePublicIdForApi } from '@/app/utils/entityPublicId';
import { esIdApiValido, normalizarIdApi, mergeTenantGlobalesListas, mergeUsuariosListas, mergeSaArbolListas, mergeJerarquiaSaListas } from '../inventarioFormulariosTenantModalTipos';

/** Datos de diagnostico y alcance que devuelve el backend junto a las opciones de autorizacion. */
export interface MetaFormulariosTenant {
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
}

/** Estado de las ramas y sus dos recargas (`refreshRamasSeleccionadas`, `refreshTarjetasConfig`). */
export function useRamasFormulariosTenant() {
  const [loading, setLoading] = useState(false);

  const [tenantGlobales, setTenantGlobales] = useState<InventarioTenantGlobalOpcion[]>([]);

  const [tenantSuperAdmins, setTenantSuperAdmins] = useState<InventarioTenantSuperAdminOpcion[]>([]);

  const [saArbolRama, setSaArbolRama] = useState<InventarioTenantSuperAdminOpcion[]>([]);

  const [jerarquiaSaCounters, setJerarquiaSaCounters] = useState<InventarioJerarquiaSaCounterIndice[]>([]);

  const [usuarios, setUsuarios] = useState<UsuarioOption[]>([]);

  const [selectedUsuarios, setSelectedUsuarios] = useState<Record<string, boolean>>({});

  const [seleccionSaId, setSeleccionSaId] = useState('');

  /** DIOS: puede marcar varios SA; al guardar se aplica la misma autorizacion a cada uno. */
  const [selectedSaIds, setSelectedSaIds] = useState<Record<string, boolean>>({});

  /** Tenant global de la rama marcados para delimitar alcance de usuarios. */
  const [selectedTenantGlobales, setSelectedTenantGlobales] = useState<Record<string, boolean>>({});

  const [tarjetasConfig, setTarjetasConfig] = useState<InventarioConfigTarjeta[]>([]);

  const [meta, setMeta] = useState<MetaFormulariosTenant | null>(null);

  const refreshTarjetasConfig = useCallback(async (saQuery?: string) => {
    const saParam = saQuery && esIdApiValido(saQuery) ? normalizePublicIdForApi(saQuery) : undefined;
    try {
      const data = await inventarioService.listarTarjetasConfig(saParam);
      setTarjetasConfig(data);
    } catch {
      setTarjetasConfig([]);
    }
  }, []);

  /** Agrega tenant global + usuarios de uno o varios SA sin resetear checkboxes marcados. */
  const refreshRamasSeleccionadas = useCallback(async (saIds: string[]) => {
    const valid = [
      ...new Set(
        saIds.map((id) => normalizePublicIdForApi(id)).filter((id) => esIdApiValido(id)),
      ),
    ];
    if (!valid.length) {
      setTenantGlobales([]);
      setUsuarios([]);
      setSaArbolRama([]);
      setJerarquiaSaCounters([]);
      setMeta((prev) =>
        prev
          ? {
              ...prev,
              tenantGlobalJerarquiaOk: false,
              totalTenantGlobalEnRama: 0,
            }
          : null,
      );
      return;
    }

    setLoading(true);
    try {
      const responses = await Promise.all(
        valid.map((id) => inventarioService.obtenerFormulariosAutorizacionOpciones(id)),
      );
      const mergedTg = mergeTenantGlobalesListas(responses.map((r) => r.tenantGlobales || []));
      const mergedUsuarios = mergeUsuariosListas(responses.map((r) => r.usuarios || []));
      const mergedSaArbol = mergeSaArbolListas(responses.map((r) => r.saArbolRama || []));
      const mergedJerarquia = mergeJerarquiaSaListas(responses.map((r) => r.jerarquiaSaCounters || []));
      setTenantGlobales(mergedTg);
      setUsuarios(mergedUsuarios);
      setSaArbolRama(mergedSaArbol);
      setJerarquiaSaCounters(mergedJerarquia);
      setSelectedTenantGlobales((prev) => {
        const next: Record<string, boolean> = {};
        mergedTg.forEach((tg) => {
          const id = normalizarIdApi(tg.iud);
          if (!id) return;
          next[id] = prev[id] ?? true;
        });
        return next;
      });
      setSelectedUsuarios((prev) => {
        const mergedIds = new Set(mergedUsuarios.map((u) => u.iud));
        const next: Record<string, boolean> = {};
        Object.entries(prev).forEach(([id, checked]) => {
          if (checked && mergedIds.has(id)) next[id] = true;
        });
        const yaMarcados = Object.values(next).some(Boolean);
        if (!yaMarcados && mergedUsuarios.length === 1) {
          next[mergedUsuarios[0].iud] = true;
        }
        return next;
      });
      setSeleccionSaId(valid[valid.length - 1]);
      const lastMeta = responses[responses.length - 1]?.meta;
      setMeta((prev) => ({
        ...(prev || {}),
        ...(lastMeta || {}),
        tenantGlobalJerarquiaOk: mergedTg.length > 0,
        totalTenantGlobalEnRama: mergedTg.length,
        totalSaArbolRama: mergedSaArbol.length,
        totalSaEnArbolRama: mergedJerarquia.length,
        totalUsuariosRama: mergedUsuarios.length,
        inventarioFormulariosModoAlcance:
          valid.length > 1 ? 'dios_multi_sa' : lastMeta?.inventarioFormulariosModoAlcance ?? prev?.inventarioFormulariosModoAlcance,
      }));
      if (mergedUsuarios.length === 0) {
        const diag = lastMeta?.diagnosticoRamaUsuarios;
        const canon = lastMeta?.jwtTenantSuperAdminCanonicoId || '—';
        const rolP = lastMeta?.tenantSuperAdminRolParametrizado;
        toast.info(
          `Sin usuarios en rama. SA canónico: ${canon.slice(-8)} · rol parametrizado: ${rolP?.nombre || '—'} · candidatos Regis: ${diag?.documentosRegisCandidatos ?? 0} · rechazados: ${diag?.rechazadosPorFiltro ?? 0}`,
        );
      }
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : 'Error al cargar ramas';
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }, []);

  return {
    loading,
    setLoading,
    tenantGlobales,
    setTenantGlobales,
    tenantSuperAdmins,
    setTenantSuperAdmins,
    saArbolRama,
    setSaArbolRama,
    jerarquiaSaCounters,
    setJerarquiaSaCounters,
    usuarios,
    setUsuarios,
    selectedUsuarios,
    setSelectedUsuarios,
    seleccionSaId,
    setSeleccionSaId,
    selectedSaIds,
    setSelectedSaIds,
    selectedTenantGlobales,
    setSelectedTenantGlobales,
    tarjetasConfig,
    setTarjetasConfig,
    meta,
    setMeta,
    refreshTarjetasConfig,
    refreshRamasSeleccionadas,
  };
}

/** Estado y recargas que comparten los demas hooks del modal. */
export type RamasFormulariosTenant = ReturnType<typeof useRamasFormulariosTenant>;

import { crearContextoDiferido } from "@/app/utils/contextoDiferido";
import { useGobernanzaActualizarHerenciaAdminEffect, useGobernanzaCatalogoPermisoUsuarioEffect, useGobernanzaPrecargaHerenciaAdminEffect, useGobernanzaPrecargaPermisoUsuarioEffect, useGobernanzaPrefillFormularioInlineEffect, useGobernanzaPrefillReglaDiosEffect, useGobernanzaRestaurarHerenciaAdminEffect, useGobernanzaScopePermisoUsuarioEffect, useGobernanzaSeleccionHerenciaUsuarioEffect, useGobernanzaSincronizarHerenciaAdminEffect, useGobernanzaVisibilidadHerenciaAdminEffect } from "@/app/hooks/gobernanza/useGobernanzaHerenciasEffects";
import { type CatalogSelection } from "@/app/services/gobernanza/support/parametrosGobernanzaPureHelpers";
import type { ParametrosGobernanzaProps } from "@/app/types/gobernanza/support/parametrosGobernanzaTypes";
import type { useEstadoPantallaGobernanza } from './useEstadoPantallaGobernanza';
import type { useModuloInlineGobernanza } from './useModuloInlineGobernanza';
import type { useEndpointsGobernanza } from './useEndpointsGobernanza';
import type { useAlcanceActorGobernanza } from './useAlcanceActorGobernanza';
import type { crearCargaGobernanza } from '@/app/hooks/gobernanza/crearCargaGobernanza';
import type { useEstadoTenantsGobernanza } from './useEstadoTenantsGobernanza';
import type { crearSelectoresReglasGobernanza } from '@/app/services/gobernanza/selectoresReglasGobernanzaService';
import type { useEstadoHerenciasGobernanza } from './useEstadoHerenciasGobernanza';
import type { crearHerenciasGobernanza } from '@/app/hooks/gobernanza/crearHerenciasGobernanza';
import type { useVistaGobernanzaDerivada } from './useVistaGobernanzaDerivada';
import type { crearSelectoresPermisosGobernanza } from '@/app/services/gobernanza/selectoresPermisosGobernanzaService';
import type { useEstadoReglasGobernanza } from './useEstadoReglasGobernanza';
import type { crearFormulariosGobernanza } from '@/app/hooks/gobernanza/crearFormulariosGobernanza';

type Opciones = Pick<ReturnType<typeof useEstadoPantallaGobernanza>, 'endpointModal' | 'loadingData' | 'formDataRef' | 'formData'>
  & Pick<ReturnType<typeof useModuloInlineGobernanza>, 'useModuloInlineFlow' | 'inlineModuloMenu'>
  & Pick<ReturnType<typeof useEndpointsGobernanza>, 'availableEndpoints'>
  & Pick<ReturnType<typeof useAlcanceActorGobernanza>, 'tenantGlobalSelectsLoaded' | 'tenantUpdateTargets'>
  & Pick<ReturnType<typeof crearCargaGobernanza>, 'hydrateData'>
  & Pick<ReturnType<typeof useEstadoTenantsGobernanza>, 'tenantSuperAdminsJerarquiaCounters' | 'tenantGlobales' | 'setTenantGlobales' | 'jerarquiaSaCounters' | 'tenantGlobalActor' | 'tenantCorporativos'>
  & Pick<ReturnType<typeof crearSelectoresReglasGobernanza>, 'isHerenciaAdminPrecargaEndpoint' | 'resolveActiveHerenciaEndpointId' | 'getFieldValue' | 'resolveTenantGlobalParaReglasEndpoint'>
  & Pick<ReturnType<typeof useEstadoHerenciasGobernanza>, 'herenciasUsuario' | 'setHerenciaAsociadaOptionsByEndpoint' | 'setHerenciaAsociadaDataByEndpoint' | 'tenantFilterByEndpoint' | 'herenciasExistentesPorTG' | 'usuariosDestinoSel'>
  & Pick<ReturnType<typeof crearHerenciasGobernanza>, 'fetchTenantGlobalesFromHerenciasJwt' | 'fetchHerenciasConReglasParaTenant' | 'fetchHerenciasAsociadasByTenantGlobal' | 'fetchTenantCorporativosByGlobal'>
  & Pick<ReturnType<typeof useVistaGobernanzaDerivada>, 'PERM_ADMIN_TENANT_GLOBAL_ACTUALIZAR_IDS'>
  & Pick<ReturnType<typeof crearSelectoresPermisosGobernanza>, 'getTenantGlobalOptions' | 'actorEsTenantGlobalScope' | 'getCorporativosDelTG' | 'getHerenciaGlobalOpcionesParaTG' | 'getHeredaOptionsPermitidasPorTenantGlobal' | 'actorEsTenantSuperAdmin' | 'getPermisosCatalog' | 'getHerenciasUsuariosSeleccionadosParaPermUsuario'>
  & Pick<ReturnType<typeof useEstadoReglasGobernanza>, 'ruleCatalogPermisosDigest' | 'heredaGlobalOptions' | 'ruleCatalog'>
  & Pick<ReturnType<typeof crearFormulariosGobernanza>, 'cargarUsuariosParaEndpoint' | 'sincronizarContextoTenantGlobalPermUsuario'>
  & {
  singleFormInline: NonNullable<ParametrosGobernanzaProps['singleFormInline']>;
  setFieldValue: (endpointId: string, key: string, value: string) => void;
  aplicarUsuariosDesdeJerarquiaRef: (endpointId: string, tgId: string) => void;
  setCatalogSelectionFor: (endpointId: string, next: CatalogSelection) => void;
};

/** Registra, en su orden, los efectos de precarga de formularios, herencias y permisos de usuario. */
export function useEfectosPrefillGobernanza(opciones: Opciones) {
    const {
        endpointModal, useModuloInlineFlow, inlineModuloMenu, singleFormInline, availableEndpoints,
        loadingData, tenantGlobalSelectsLoaded, tenantUpdateTargets, hydrateData,
        tenantSuperAdminsJerarquiaCounters, tenantGlobales, isHerenciaAdminPrecargaEndpoint,
        herenciasUsuario, resolveActiveHerenciaEndpointId, fetchTenantGlobalesFromHerenciasJwt,
        setTenantGlobales, PERM_ADMIN_TENANT_GLOBAL_ACTUALIZAR_IDS, setFieldValue,
        fetchHerenciasConReglasParaTenant, getFieldValue, getTenantGlobalOptions,
        setHerenciaAsociadaOptionsByEndpoint, setHerenciaAsociadaDataByEndpoint, jerarquiaSaCounters,
        tenantGlobalActor, ruleCatalogPermisosDigest, formDataRef, fetchHerenciasAsociadasByTenantGlobal,
        actorEsTenantGlobalScope, getCorporativosDelTG, fetchTenantCorporativosByGlobal,
        getHerenciaGlobalOpcionesParaTG, tenantCorporativos, resolveTenantGlobalParaReglasEndpoint, formData,
        aplicarUsuariosDesdeJerarquiaRef, cargarUsuariosParaEndpoint, tenantFilterByEndpoint,
        getHeredaOptionsPermitidasPorTenantGlobal, actorEsTenantSuperAdmin,
        sincronizarContextoTenantGlobalPermUsuario, heredaGlobalOptions, ruleCatalog,
        herenciasExistentesPorTG, usuariosDestinoSel, setCatalogSelectionFor, getPermisosCatalog,
        getHerenciasUsuariosSeleccionadosParaPermUsuario,
    } = opciones;
    useGobernanzaPrefillReglaDiosEffect(crearContextoDiferido({ endpointModal: () => endpointModal, useModuloInlineFlow: () => useModuloInlineFlow, inlineModuloMenu: () => inlineModuloMenu, singleFormInline: () => singleFormInline, availableEndpoints: () => availableEndpoints, loadingData: () => loadingData, tenantGlobalSelectsLoaded: () => tenantGlobalSelectsLoaded, tenantUpdateTargets: () => tenantUpdateTargets, hydrateData: () => hydrateData, tenantSuperAdminsJerarquiaCounters: () => tenantSuperAdminsJerarquiaCounters, tenantGlobales: () => tenantGlobales }), [
        endpointModal?.id,
        useModuloInlineFlow,
        inlineModuloMenu.activeEndpoint?.id,
        singleFormInline,
        availableEndpoints[0]?.id,
        tenantGlobales.length,
        tenantSuperAdminsJerarquiaCounters.length,
        loadingData,
        tenantGlobalSelectsLoaded,
        tenantUpdateTargets.length,
    ]);
    useGobernanzaPrefillFormularioInlineEffect(crearContextoDiferido({ useModuloInlineFlow: () => useModuloInlineFlow, inlineModuloMenu: () => inlineModuloMenu, isHerenciaAdminPrecargaEndpoint: () => isHerenciaAdminPrecargaEndpoint, loadingData: () => loadingData, tenantGlobalSelectsLoaded: () => tenantGlobalSelectsLoaded, tenantUpdateTargets: () => tenantUpdateTargets, tenantGlobales: () => tenantGlobales, herenciasUsuario: () => herenciasUsuario, hydrateData: () => hydrateData }), [
        useModuloInlineFlow,
        inlineModuloMenu.activeEndpoint,
        tenantGlobalSelectsLoaded,
        tenantUpdateTargets.length,
        loadingData,
        tenantGlobales.length,
        herenciasUsuario.length,
    ]);
    useGobernanzaPrecargaHerenciaAdminEffect(crearContextoDiferido({ resolveActiveHerenciaEndpointId: () => resolveActiveHerenciaEndpointId, isHerenciaAdminPrecargaEndpoint: () => isHerenciaAdminPrecargaEndpoint, loadingData: () => loadingData, tenantGlobales: () => tenantGlobales, fetchTenantGlobalesFromHerenciasJwt: () => fetchTenantGlobalesFromHerenciasJwt, setTenantGlobales: () => setTenantGlobales, PERM_ADMIN_TENANT_GLOBAL_ACTUALIZAR_IDS: () => PERM_ADMIN_TENANT_GLOBAL_ACTUALIZAR_IDS, setFieldValue: () => setFieldValue, fetchHerenciasConReglasParaTenant: () => fetchHerenciasConReglasParaTenant }), [
        endpointModal?.id,
        useModuloInlineFlow,
        inlineModuloMenu.activeEndpoint?.id,
        loadingData,
        tenantGlobales.length,
    ]);
    useGobernanzaRestaurarHerenciaAdminEffect(crearContextoDiferido({ resolveActiveHerenciaEndpointId: () => resolveActiveHerenciaEndpointId, isHerenciaAdminPrecargaEndpoint: () => isHerenciaAdminPrecargaEndpoint, loadingData: () => loadingData, getFieldValue: () => getFieldValue, getTenantGlobalOptions: () => getTenantGlobalOptions, fetchHerenciasConReglasParaTenant: () => fetchHerenciasConReglasParaTenant, setFieldValue: () => setFieldValue, setHerenciaAsociadaOptionsByEndpoint: () => setHerenciaAsociadaOptionsByEndpoint, setHerenciaAsociadaDataByEndpoint: () => setHerenciaAsociadaDataByEndpoint }), [
        endpointModal?.id,
        useModuloInlineFlow,
        inlineModuloMenu.activeEndpoint?.id,
        loadingData,
        tenantGlobales.length,
        tenantSuperAdminsJerarquiaCounters.length,
        jerarquiaSaCounters.length,
        herenciasUsuario.length,
        tenantGlobalActor?.tenantSuperAdminId,
        tenantGlobalActor?.tenantGlobalId,
        tenantGlobalActor?.tenantCorporativoId,
        tenantGlobalActor?.saJerarquiaTieneCorporativoEnCounters,
    ]);
    useGobernanzaActualizarHerenciaAdminEffect(crearContextoDiferido({ loadingData: () => loadingData, resolveActiveHerenciaEndpointId: () => resolveActiveHerenciaEndpointId, PERM_ADMIN_TENANT_GLOBAL_ACTUALIZAR_IDS: () => PERM_ADMIN_TENANT_GLOBAL_ACTUALIZAR_IDS, getFieldValue: () => getFieldValue, fetchHerenciasConReglasParaTenant: () => fetchHerenciasConReglasParaTenant }), [ruleCatalogPermisosDigest, loadingData, endpointModal?.id, useModuloInlineFlow, inlineModuloMenu.activeEndpoint?.id]);
    useGobernanzaVisibilidadHerenciaAdminEffect(crearContextoDiferido({ loadingData: () => loadingData, resolveActiveHerenciaEndpointId: () => resolveActiveHerenciaEndpointId, PERM_ADMIN_TENANT_GLOBAL_ACTUALIZAR_IDS: () => PERM_ADMIN_TENANT_GLOBAL_ACTUALIZAR_IDS, formDataRef: () => formDataRef, fetchHerenciasConReglasParaTenant: () => fetchHerenciasConReglasParaTenant, fetchHerenciasAsociadasByTenantGlobal: () => fetchHerenciasAsociadasByTenantGlobal }), [loadingData, endpointModal?.id, useModuloInlineFlow, inlineModuloMenu.activeEndpoint?.id]);
    useGobernanzaPrecargaPermisoUsuarioEffect(crearContextoDiferido({ endpointModal: () => endpointModal, actorEsTenantGlobalScope: () => actorEsTenantGlobalScope, tenantGlobalActor: () => tenantGlobalActor, getCorporativosDelTG: () => getCorporativosDelTG, fetchTenantCorporativosByGlobal: () => fetchTenantCorporativosByGlobal, getHerenciaGlobalOpcionesParaTG: () => getHerenciaGlobalOpcionesParaTG, getFieldValue: () => getFieldValue, setFieldValue: () => setFieldValue }), [
        endpointModal,
        tenantGlobalActor?.tenantGlobalId,
        herenciasUsuario.length,
        tenantCorporativos.length,
    ]);
    useGobernanzaSincronizarHerenciaAdminEffect(crearContextoDiferido({ endpointModal: () => endpointModal, useModuloInlineFlow: () => useModuloInlineFlow, inlineModuloMenu: () => inlineModuloMenu, resolveTenantGlobalParaReglasEndpoint: () => resolveTenantGlobalParaReglasEndpoint, formData: () => formData, aplicarUsuariosDesdeJerarquiaRef: () => aplicarUsuariosDesdeJerarquiaRef, cargarUsuariosParaEndpoint: () => cargarUsuariosParaEndpoint }), [
        endpointModal?.id,
        useModuloInlineFlow,
        inlineModuloMenu.activeEndpoint?.id,
        formData['tenant-crear-global-reglas']?.tenantGlobal,
        tenantFilterByEndpoint['tenant-actualizar-global-reglas'],
    ]);
    useGobernanzaSeleccionHerenciaUsuarioEffect(crearContextoDiferido({ getFieldValue: () => getFieldValue, actorEsTenantGlobalScope: () => actorEsTenantGlobalScope, tenantGlobalActor: () => tenantGlobalActor, setFieldValue: () => setFieldValue, cargarUsuariosParaEndpoint: () => cargarUsuariosParaEndpoint, getHeredaOptionsPermitidasPorTenantGlobal: () => getHeredaOptionsPermitidasPorTenantGlobal, actorEsTenantSuperAdmin: () => actorEsTenantSuperAdmin, tenantGlobales: () => tenantGlobales, sincronizarContextoTenantGlobalPermUsuario: () => sincronizarContextoTenantGlobalPermUsuario }), [
        heredaGlobalOptions.length,
        herenciasUsuario.length,
        tenantGlobales.length,
        tenantGlobalActor?.tenantSuperAdminId,
        Object.keys(ruleCatalog || {}).length,
    ]);
    useGobernanzaScopePermisoUsuarioEffect(crearContextoDiferido({ actorEsTenantSuperAdmin: () => actorEsTenantSuperAdmin, endpointModal: () => endpointModal, formData: () => formData, herenciasExistentesPorTG: () => herenciasExistentesPorTG, usuariosDestinoSel: () => usuariosDestinoSel, setFieldValue: () => setFieldValue, setCatalogSelectionFor: () => setCatalogSelectionFor, getPermisosCatalog: () => getPermisosCatalog }), [
        herenciasExistentesPorTG,
        usuariosDestinoSel,
        endpointModal?.id,
        tenantGlobalActor?.tenantSuperAdminId,
        Object.keys(ruleCatalog || {}).length,
    ]);
    useGobernanzaCatalogoPermisoUsuarioEffect(crearContextoDiferido({ actorEsTenantSuperAdmin: () => actorEsTenantSuperAdmin, endpointModal: () => endpointModal, formData: () => formData, usuariosDestinoSel: () => usuariosDestinoSel, getHerenciasUsuariosSeleccionadosParaPermUsuario: () => getHerenciasUsuariosSeleccionadosParaPermUsuario, getFieldValue: () => getFieldValue, setFieldValue: () => setFieldValue, herenciasUsuario: () => herenciasUsuario, herenciasExistentesPorTG: () => herenciasExistentesPorTG, setCatalogSelectionFor: () => setCatalogSelectionFor }), [
        endpointModal?.id,
        formData['perm-usuario-tenant-global']?.tenantGlobalScope,
        usuariosDestinoSel,
        herenciasUsuario.length,
        herenciasExistentesPorTG,
    ]);
}

import { crearContextoDiferido } from "@/app/utils/contextoDiferido";
import { useGobernanzaAccionesDiosInicialesEffect, useGobernanzaActualizarReglasPorSaEffect, useGobernanzaFiltroTenantReglasEffect, useGobernanzaHerenciaReglaCrearEffect, useGobernanzaPoliticasRuntimeEffect, useGobernanzaPrefillReglasTenantEffect, useGobernanzaPreseleccionReglaEndpointEffect, useGobernanzaRecorteCatalogoReglasEffect, useGobernanzaRecursosDiosInicialesEffect, useGobernanzaReglaPadreCrearEffect, useGobernanzaScopeActualizarReglasEffect, useGobernanzaSeleccionAccionesCrearEffect, useGobernanzaSeleccionVistasCrearEffect, useGobernanzaSuiteSeleccionadaEffect } from "@/app/hooks/gobernanza/useGobernanzaReglasEffects";
import { type CatalogSelection } from "@/app/services/gobernanza/support/parametrosGobernanzaPureHelpers";
import type { ParametrosGobernanzaProps } from "@/app/types/gobernanza/support/parametrosGobernanzaTypes";
import type { crearSelectoresPermisosGobernanza } from '@/app/services/gobernanza/selectoresPermisosGobernanzaService';
import type { crearSelectoresReglasGobernanza } from '@/app/services/gobernanza/selectoresReglasGobernanzaService';
import type { useEstadoReglasGobernanza } from './useEstadoReglasGobernanza';
import type { useEstadoPantallaGobernanza } from './useEstadoPantallaGobernanza';
import type { useModuloInlineGobernanza } from './useModuloInlineGobernanza';
import type { useVistaGobernanzaDerivada } from './useVistaGobernanzaDerivada';
import type { useEstadoHerenciasGobernanza } from './useEstadoHerenciasGobernanza';
import type { useEstadoTenantsGobernanza } from './useEstadoTenantsGobernanza';
import type { crearHerenciasGobernanza } from '@/app/hooks/gobernanza/crearHerenciasGobernanza';
import type { crearSeleccionReglasGobernanza } from './crearSeleccionReglasGobernanza';
import type { crearFormulariosGobernanza } from '@/app/hooks/gobernanza/crearFormulariosGobernanza';
import type { useReglaDiosGobernanza } from './useReglaDiosGobernanza';
import type { useEstadoRecursosGobernanza } from './useEstadoRecursosGobernanza';

type Opciones = Pick<ReturnType<typeof crearSelectoresPermisosGobernanza>, 'resolveActiveReglasEndpointId' | 'getTenantGlobalesOpcionesPorSaActualizar'>
  & Pick<ReturnType<typeof crearSelectoresReglasGobernanza>, 'getFieldValue' | 'parsePoliticasRuntimeIdsFromRule' | 'permiteReglaDiosEnActualizarReglasGlobales' | 'resolveTenantGlobalIdFromRule' | 'politicaRuntimeId' | 'getDiosReglaTenantsSel' | 'resolveSaIdCanonicoParaReglas' | 'actualizarReglasGlobalesSoloLectura' | 'resolveTenantGlobalParaReglasEndpoint' | 'getDiosReglaUsuariosPorTenantSel' | 'resolveSaParaReglasGlobalesEndpoint'>
  & Pick<ReturnType<typeof useEstadoReglasGobernanza>, 'ruleCatalog' | 'setPoliticasRuntimeCatalog' | 'setReglasPoliticasRuntimeSel' | 'setRuleCatalog' | 'diosReglaTenantsSel' | 'ruleCatalogRef' | 'reglas' | 'contextos' | 'dominioPorSaMap' | 'reglaDiosAplicadaRef' | 'diosReglaUsuariosPorTenantSel' | 'reglaUsuarioAplicadaRef' | 'acciones' | 'setDiosReglaAccionesSeleccion' | 'vistas' | 'setDiosReglaRecursosSeleccion'>
  & Pick<ReturnType<typeof useEstadoPantallaGobernanza>, 'endpointModal' | 'formData' | 'loadingData'>
  & Pick<ReturnType<typeof useModuloInlineGobernanza>, 'useModuloInlineFlow' | 'inlineModuloMenu'>
  & Pick<ReturnType<typeof useVistaGobernanzaDerivada>, 'preferredActionId'>
  & Pick<ReturnType<typeof useEstadoHerenciasGobernanza>, 'setCrearReglasJerarquiaSyncing' | 'saFilterByEndpoint' | 'setSaFilterByEndpoint' | 'tenantFilterByEndpoint' | 'setTenantFilterByEndpoint'>
  & Pick<ReturnType<typeof useEstadoTenantsGobernanza>, 'tenantGlobales' | 'tenantGlobalActor' | 'jerarquiaSaCounters' | 'tenantSuperAdminsJerarquiaCounters' | 'tenantGlobalSelects'>
  & Pick<ReturnType<typeof crearHerenciasGobernanza>, 'refreshReglasCatalogoPorSaActualizar'>
  & Pick<ReturnType<typeof crearSeleccionReglasGobernanza>, 'seleccionarReglaJerarquiaPorSaActualizar' | 'ensureReglaSeleccionadaParaVista' | 'seleccionarReglaParametrizadaPorTenantActualizar' | 'setDiosReglaTenantsSelFor'>
  & Pick<ReturnType<typeof crearFormulariosGobernanza>, 'cargarUsuariosParaEndpoint'>
  & Pick<ReturnType<typeof useReglaDiosGobernanza>, 'aplicarSecurityPlatformDesdeSaDiosRegla' | 'resolverReglaDiosParaSa' | 'aplicarReglaDiosParametrizadaAlFormulario'>
  & Pick<ReturnType<typeof useEstadoRecursosGobernanza>, 'diosRecursosJerarquiaFlat' | 'rutasJerarquia'>
  & {
  initialEndpointId: ParametrosGobernanzaProps['initialEndpointId'];
  aplicarUsuariosDesdeJerarquiaRef: (endpointId: string, tgId: string) => void;
  setFieldValue: (endpointId: string, key: string, value: string) => void;
  setCatalogSelectionFor: (endpointId: string, next: CatalogSelection) => void;
};

/** Registra, en su orden, los efectos de los formularios de reglas. */
export function useEfectosReglasGobernanza(opciones: Opciones) {
    const {
        resolveActiveReglasEndpointId, getFieldValue, ruleCatalog, setPoliticasRuntimeCatalog,
        parsePoliticasRuntimeIdsFromRule, setReglasPoliticasRuntimeSel, endpointModal, useModuloInlineFlow,
        inlineModuloMenu, preferredActionId, initialEndpointId, formData, setCrearReglasJerarquiaSyncing,
        tenantGlobales, tenantGlobalActor, permiteReglaDiosEnActualizarReglasGlobales, setRuleCatalog,
        jerarquiaSaCounters, tenantSuperAdminsJerarquiaCounters, resolveTenantGlobalIdFromRule,
        politicaRuntimeId, getDiosReglaTenantsSel, diosReglaTenantsSel, saFilterByEndpoint,
        resolveSaIdCanonicoParaReglas, setSaFilterByEndpoint, refreshReglasCatalogoPorSaActualizar,
        ruleCatalogRef, actualizarReglasGlobalesSoloLectura, seleccionarReglaJerarquiaPorSaActualizar,
        tenantFilterByEndpoint, ensureReglaSeleccionadaParaVista, getTenantGlobalesOpcionesPorSaActualizar,
        setTenantFilterByEndpoint, seleccionarReglaParametrizadaPorTenantActualizar,
        aplicarUsuariosDesdeJerarquiaRef, cargarUsuariosParaEndpoint, loadingData, reglas, contextos,
        resolveTenantGlobalParaReglasEndpoint, setDiosReglaTenantsSelFor, setFieldValue,
        aplicarSecurityPlatformDesdeSaDiosRegla, dominioPorSaMap, tenantGlobalSelects,
        resolverReglaDiosParaSa, getDiosReglaUsuariosPorTenantSel, reglaDiosAplicadaRef,
        aplicarReglaDiosParametrizadaAlFormulario, diosReglaUsuariosPorTenantSel,
        resolveSaParaReglasGlobalesEndpoint, reglaUsuarioAplicadaRef, setCatalogSelectionFor, acciones,
        setDiosReglaAccionesSeleccion, diosRecursosJerarquiaFlat, vistas, rutasJerarquia,
        setDiosReglaRecursosSeleccion,
    } = opciones;
    useGobernanzaPoliticasRuntimeEffect(crearContextoDiferido({ resolveActiveReglasEndpointId: () => resolveActiveReglasEndpointId, getFieldValue: () => getFieldValue, ruleCatalog: () => ruleCatalog, setPoliticasRuntimeCatalog: () => setPoliticasRuntimeCatalog, parsePoliticasRuntimeIdsFromRule: () => parsePoliticasRuntimeIdsFromRule, setReglasPoliticasRuntimeSel: () => setReglasPoliticasRuntimeSel }), [
        endpointModal?.id,
        useModuloInlineFlow,
        inlineModuloMenu.activeEndpoint?.id,
        preferredActionId,
        initialEndpointId,
        formData['tenant-actualizar-global-reglas']?.['x-regla-id'],
        ruleCatalog,
    ]);
    useGobernanzaReglaPadreCrearEffect(crearContextoDiferido({ resolveActiveReglasEndpointId: () => resolveActiveReglasEndpointId, formData: () => formData, setCrearReglasJerarquiaSyncing: () => setCrearReglasJerarquiaSyncing, tenantGlobales: () => tenantGlobales, tenantGlobalActor: () => tenantGlobalActor, permiteReglaDiosEnActualizarReglasGlobales: () => permiteReglaDiosEnActualizarReglasGlobales, setRuleCatalog: () => setRuleCatalog }), [
        endpointModal?.id,
        useModuloInlineFlow,
        inlineModuloMenu.activeEndpoint?.id,
        preferredActionId,
        initialEndpointId,
        formData['tenant-crear-global-reglas']?.tenantGlobal,
        tenantGlobales,
        tenantGlobalActor?.tenantSuperAdminId,
        tenantGlobalActor?.rol,
        tenantGlobalActor?.jwtTienePoliticaHerenciaRutas,
        jerarquiaSaCounters.length,
        tenantSuperAdminsJerarquiaCounters.length,
    ]);
    useGobernanzaHerenciaReglaCrearEffect(crearContextoDiferido({ resolveActiveReglasEndpointId: () => resolveActiveReglasEndpointId, formData: () => formData, setPoliticasRuntimeCatalog: () => setPoliticasRuntimeCatalog, setReglasPoliticasRuntimeSel: () => setReglasPoliticasRuntimeSel, tenantGlobales: () => tenantGlobales, tenantGlobalActor: () => tenantGlobalActor, ruleCatalog: () => ruleCatalog, resolveTenantGlobalIdFromRule: () => resolveTenantGlobalIdFromRule, parsePoliticasRuntimeIdsFromRule: () => parsePoliticasRuntimeIdsFromRule, politicaRuntimeId: () => politicaRuntimeId }), [
        endpointModal?.id,
        useModuloInlineFlow,
        inlineModuloMenu.activeEndpoint?.id,
        preferredActionId,
        initialEndpointId,
        formData['tenant-crear-global-reglas']?.tenantGlobal,
        tenantGlobales,
        tenantGlobalActor?.tenantSuperAdminId,
        ruleCatalog,
    ]);
    useGobernanzaPreseleccionReglaEndpointEffect(crearContextoDiferido({ endpointModal: () => endpointModal, useModuloInlineFlow: () => useModuloInlineFlow, inlineModuloMenu: () => inlineModuloMenu, tenantGlobalActor: () => tenantGlobalActor, getDiosReglaTenantsSel: () => getDiosReglaTenantsSel, getFieldValue: () => getFieldValue, ruleCatalog: () => ruleCatalog, setReglasPoliticasRuntimeSel: () => setReglasPoliticasRuntimeSel, parsePoliticasRuntimeIdsFromRule: () => parsePoliticasRuntimeIdsFromRule }), [
        endpointModal?.id,
        useModuloInlineFlow,
        inlineModuloMenu.activeEndpoint?.id,
        diosReglaTenantsSel,
        ruleCatalog,
        tenantGlobalActor?.tenantSuperAdminId,
    ]);
    useGobernanzaScopeActualizarReglasEffect(crearContextoDiferido({ resolveActiveReglasEndpointId: () => resolveActiveReglasEndpointId, tenantGlobalActor: () => tenantGlobalActor, saFilterByEndpoint: () => saFilterByEndpoint, resolveSaIdCanonicoParaReglas: () => resolveSaIdCanonicoParaReglas, setSaFilterByEndpoint: () => setSaFilterByEndpoint }), [
        endpointModal?.id,
        useModuloInlineFlow,
        inlineModuloMenu.activeEndpoint?.id,
        preferredActionId,
        initialEndpointId,
        tenantGlobalActor?.tenantSuperAdminId,
        tenantSuperAdminsJerarquiaCounters.length,
        jerarquiaSaCounters.length,
        saFilterByEndpoint,
    ]);
    useGobernanzaActualizarReglasPorSaEffect(crearContextoDiferido({ resolveActiveReglasEndpointId: () => resolveActiveReglasEndpointId, saFilterByEndpoint: () => saFilterByEndpoint, tenantGlobalActor: () => tenantGlobalActor, refreshReglasCatalogoPorSaActualizar: () => refreshReglasCatalogoPorSaActualizar, ruleCatalogRef: () => ruleCatalogRef, actualizarReglasGlobalesSoloLectura: () => actualizarReglasGlobalesSoloLectura, seleccionarReglaJerarquiaPorSaActualizar: () => seleccionarReglaJerarquiaPorSaActualizar, tenantFilterByEndpoint: () => tenantFilterByEndpoint, ensureReglaSeleccionadaParaVista: () => ensureReglaSeleccionadaParaVista, getTenantGlobalesOpcionesPorSaActualizar: () => getTenantGlobalesOpcionesPorSaActualizar, setTenantFilterByEndpoint: () => setTenantFilterByEndpoint, seleccionarReglaParametrizadaPorTenantActualizar: () => seleccionarReglaParametrizadaPorTenantActualizar, aplicarUsuariosDesdeJerarquiaRef: () => aplicarUsuariosDesdeJerarquiaRef, cargarUsuariosParaEndpoint: () => cargarUsuariosParaEndpoint }), [
        endpointModal?.id,
        useModuloInlineFlow,
        inlineModuloMenu.activeEndpoint?.id,
        preferredActionId,
        initialEndpointId,
        saFilterByEndpoint,
        tenantFilterByEndpoint,
        tenantGlobales.length,
        tenantSuperAdminsJerarquiaCounters.length,
        jerarquiaSaCounters.length,
        loadingData,
        reglas.length,
        contextos.length,
        tenantGlobalActor?.rol,
        tenantGlobalActor?.tenantSuperAdminId,
        // ruleCatalog excluido: loadDeltaForRule lo actualiza y generaría loop infinito.
    ]);
    useGobernanzaFiltroTenantReglasEffect(crearContextoDiferido({ resolveActiveReglasEndpointId: () => resolveActiveReglasEndpointId, resolveTenantGlobalParaReglasEndpoint: () => resolveTenantGlobalParaReglasEndpoint, ensureReglaSeleccionadaParaVista: () => ensureReglaSeleccionadaParaVista }), [
        endpointModal?.id,
        useModuloInlineFlow,
        inlineModuloMenu.activeEndpoint?.id,
        preferredActionId,
        initialEndpointId,
        reglas.length,
        tenantFilterByEndpoint,
        saFilterByEndpoint,
        contextos.length,
        ruleCatalog,
    ]);
    useGobernanzaRecorteCatalogoReglasEffect(crearContextoDiferido({ endpointModal: () => endpointModal, useModuloInlineFlow: () => useModuloInlineFlow, inlineModuloMenu: () => inlineModuloMenu, tenantGlobalActor: () => tenantGlobalActor, getDiosReglaTenantsSel: () => getDiosReglaTenantsSel, setDiosReglaTenantsSelFor: () => setDiosReglaTenantsSelFor, getFieldValue: () => getFieldValue, setFieldValue: () => setFieldValue, aplicarSecurityPlatformDesdeSaDiosRegla: () => aplicarSecurityPlatformDesdeSaDiosRegla, dominioPorSaMap: () => dominioPorSaMap }), [
        endpointModal?.id,
        useModuloInlineFlow,
        inlineModuloMenu.activeEndpoint?.id,
        tenantGlobalActor?.tenantSuperAdminId,
        dominioPorSaMap,
        aplicarSecurityPlatformDesdeSaDiosRegla,
    ]);
    useGobernanzaSuiteSeleccionadaEffect(crearContextoDiferido({ endpointModal: () => endpointModal, useModuloInlineFlow: () => useModuloInlineFlow, inlineModuloMenu: () => inlineModuloMenu, tenantGlobalActor: () => tenantGlobalActor, getDiosReglaTenantsSel: () => getDiosReglaTenantsSel, getFieldValue: () => getFieldValue, aplicarSecurityPlatformDesdeSaDiosRegla: () => aplicarSecurityPlatformDesdeSaDiosRegla }), [
        endpointModal?.id,
        useModuloInlineFlow,
        inlineModuloMenu.activeEndpoint?.id,
        diosReglaTenantsSel,
        tenantSuperAdminsJerarquiaCounters,
        tenantGlobalSelects.nvlGeneracionTenant,
        tenantGlobalActor?.tenantSuperAdminId,
        aplicarSecurityPlatformDesdeSaDiosRegla,
    ]);
    useGobernanzaSeleccionVistasCrearEffect(crearContextoDiferido({ endpointModal: () => endpointModal, useModuloInlineFlow: () => useModuloInlineFlow, inlineModuloMenu: () => inlineModuloMenu, tenantGlobalActor: () => tenantGlobalActor, getDiosReglaTenantsSel: () => getDiosReglaTenantsSel, getFieldValue: () => getFieldValue, dominioPorSaMap: () => dominioPorSaMap, setFieldValue: () => setFieldValue }), [
        endpointModal?.id,
        useModuloInlineFlow,
        inlineModuloMenu.activeEndpoint?.id,
        diosReglaTenantsSel,
        dominioPorSaMap,
        tenantGlobalActor?.tenantSuperAdminId,
    ]);
    useGobernanzaSeleccionAccionesCrearEffect(crearContextoDiferido({ endpointModal: () => endpointModal, useModuloInlineFlow: () => useModuloInlineFlow, inlineModuloMenu: () => inlineModuloMenu, tenantGlobalActor: () => tenantGlobalActor, getDiosReglaTenantsSel: () => getDiosReglaTenantsSel, getFieldValue: () => getFieldValue, resolverReglaDiosParaSa: () => resolverReglaDiosParaSa, getDiosReglaUsuariosPorTenantSel: () => getDiosReglaUsuariosPorTenantSel, reglaDiosAplicadaRef: () => reglaDiosAplicadaRef, aplicarReglaDiosParametrizadaAlFormulario: () => aplicarReglaDiosParametrizadaAlFormulario }), [
        endpointModal?.id,
        useModuloInlineFlow,
        inlineModuloMenu.activeEndpoint?.id,
        diosReglaTenantsSel,
        diosReglaUsuariosPorTenantSel,
        tenantGlobalActor?.tenantSuperAdminId,
        resolverReglaDiosParaSa,
        aplicarReglaDiosParametrizadaAlFormulario,
    ]);
    useGobernanzaPrefillReglasTenantEffect(crearContextoDiferido({ endpointModal: () => endpointModal, useModuloInlineFlow: () => useModuloInlineFlow, inlineModuloMenu: () => inlineModuloMenu, resolveSaParaReglasGlobalesEndpoint: () => resolveSaParaReglasGlobalesEndpoint, getDiosReglaUsuariosPorTenantSel: () => getDiosReglaUsuariosPorTenantSel, ruleCatalog: () => ruleCatalog, reglaUsuarioAplicadaRef: () => reglaUsuarioAplicadaRef, setFieldValue: () => setFieldValue, setCatalogSelectionFor: () => setCatalogSelectionFor, setReglasPoliticasRuntimeSel: () => setReglasPoliticasRuntimeSel }), [
        endpointModal?.id,
        useModuloInlineFlow,
        inlineModuloMenu.activeEndpoint?.id,
        diosReglaUsuariosPorTenantSel,
        ruleCatalog,
    ]);
    useGobernanzaAccionesDiosInicialesEffect(crearContextoDiferido({ acciones: () => acciones, setDiosReglaAccionesSeleccion: () => setDiosReglaAccionesSeleccion }), [acciones]);
    useGobernanzaRecursosDiosInicialesEffect(crearContextoDiferido({ diosRecursosJerarquiaFlat: () => diosRecursosJerarquiaFlat, vistas: () => vistas, rutasJerarquia: () => rutasJerarquia, setDiosReglaRecursosSeleccion: () => setDiosReglaRecursosSeleccion }), [vistas, rutasJerarquia, diosRecursosJerarquiaFlat]);
}

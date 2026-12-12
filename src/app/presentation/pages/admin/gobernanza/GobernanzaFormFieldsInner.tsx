import { GobernanzaCamposCatalogoCorporativo } from './campos-formulario/GobernanzaCamposCatalogoCorporativo';
import { GobernanzaCamposGenericos } from './campos-formulario/GobernanzaCamposGenericos';
import { GobernanzaCamposHerencias } from './campos-formulario/GobernanzaCamposHerencias';
import { GobernanzaCamposPermisoUsuario } from './campos-formulario/GobernanzaCamposPermisoUsuario';
import { GobernanzaCamposRecursosDios } from './campos-formulario/GobernanzaCamposRecursosDios';
import { GobernanzaCamposSincronizacion } from './campos-formulario/GobernanzaCamposSincronizacion';
import { GobernanzaCamposUsuariosDestino } from './campos-formulario/GobernanzaCamposUsuariosDestino';
import React from 'react';
import { useParametrosGobernanzaCtx } from './ParametrosGobernanzaCtx';
import type { EndpointSpec } from './parametrosGobernanzaTypes';
import { crearManejadoresFormulario } from '@/app/hooks/gobernanza/formulario/crearManejadoresFormulario';

export const GobernanzaFormFieldsInner: React.FC<{
  endpoint: EndpointSpec;
  opts?: { omitGenericFields?: boolean };
}> = ({ endpoint, opts }) => {
  const contexto = useParametrosGobernanzaCtx();
  const {
    herenciaAsociadaDataByEndpoint,
    herenciasExistentesPorTG,
    herenciasUsuario,
    ruleCatalog,
    tenantGlobalActor,
    tenantGlobalSelects,
    setDeltaByEndpoint,
    setHerenciaAsociadaDataByEndpoint,
    setHerenciaAsociadaOptionsByEndpoint,
    setReglasPoliticasRuntimeSel,
    setSaFilterByEndpoint,
    setSuiteSelByEndpoint,
    setTenantFilterByEndpoint,
    setUsuariosDestinoSel,
    setVistasDesactivarSeleccion,
    setCatalogSelectionFor,
    setDiosReglaUsuariosPorTenantFor,
    setFieldValue,
    setPermisos,
    getTenantGlobalesOpcionesPorSaActualizar,
    fetchHerenciasAsociadasByTenantGlobal,
    fetchHerenciasConReglasParaTenant,
    renderHerenciaSelectionBuilder,
    cargarUsuariosParaEndpoint,
    cargarHerenciasPorUsuario,
    actualizarReglasGlobalesSoloLectura,
    limpiarActualizarReglasAlCambiarSa,
    refreshReglasCatalogoPorSaActualizar,
    resolveSaIdCanonicoParaReglas,
    seleccionarReglaJerarquiaPorSaActualizar,
    seleccionarReglaParametrizadaPorTenantActualizar,
    sincronizarContextoTenantGlobalPermUsuario,
    applyHerenciaAsociadaSelection,
    aplicarUsuariosDesdeJerarquiaRef,
  } = contexto;
  const [filtroRutasDios, setFiltroRutasDios] = React.useState('');
  const manejadores = crearManejadoresFormulario(endpoint, {
    setFieldValue,
    setHerenciaAsociadaOptionsByEndpoint,
    setHerenciaAsociadaDataByEndpoint,
    fetchHerenciasAsociadasByTenantGlobal,
    applyHerenciaAsociadaSelection,
    fetchHerenciasConReglasParaTenant,
    setVistasDesactivarSeleccion,
    setUsuariosDestinoSel,
    sincronizarContextoTenantGlobalPermUsuario,
    setCatalogSelectionFor,
    setDiosReglaUsuariosPorTenantFor,
    setPermisos,
    aplicarUsuariosDesdeJerarquiaRef,
    cargarUsuariosParaEndpoint,
    herenciaAsociadaDataByEndpoint,
    resolveSaIdCanonicoParaReglas,
    setSaFilterByEndpoint,
    limpiarActualizarReglasAlCambiarSa,
    refreshReglasCatalogoPorSaActualizar,
    actualizarReglasGlobalesSoloLectura,
    seleccionarReglaJerarquiaPorSaActualizar,
    getTenantGlobalesOpcionesPorSaActualizar,
    setTenantFilterByEndpoint,
    seleccionarReglaParametrizadaPorTenantActualizar,
    setDeltaByEndpoint,
    setReglasPoliticasRuntimeSel,
    herenciasExistentesPorTG,
    cargarHerenciasPorUsuario,
    tenantGlobalSelects,
    tenantGlobalActor,
    ruleCatalog,
    herenciasUsuario,
    setSuiteSelByEndpoint,
  });

  return (
    <>
      <GobernanzaCamposSincronizacion contexto={contexto} endpoint={endpoint} />
      <GobernanzaCamposHerencias contexto={contexto} endpoint={endpoint} manejadores={manejadores} />
      <GobernanzaCamposCatalogoCorporativo contexto={contexto} endpoint={endpoint} />
      <GobernanzaCamposGenericos contexto={contexto} endpoint={endpoint} opts={opts} manejadores={manejadores} />
      <GobernanzaCamposPermisoUsuario contexto={contexto} endpoint={endpoint} manejadores={manejadores} />
      <GobernanzaCamposUsuariosDestino contexto={contexto} endpoint={endpoint} manejadores={manejadores} />
      {endpoint.id === 'perm-usuario-tenant-global' ? renderHerenciaSelectionBuilder(endpoint) : null}
      <GobernanzaCamposRecursosDios contexto={contexto} endpoint={endpoint} filtroRutasDios={filtroRutasDios} setFiltroRutasDios={setFiltroRutasDios} />
    </>
  );
};

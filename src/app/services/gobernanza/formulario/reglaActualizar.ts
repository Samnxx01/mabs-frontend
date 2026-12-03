/**
 * Qué reglas se ofrecen en «actualizar reglas globales» y en qué modo, movido tal cual desde
 * GobernanzaFormFieldsInner (§ Componentes sin lógica). El flujo se resuelve por SuperAdmin.
 */
import type { ReglaOption } from '@/app/services/gobernanza/support/parametrosGobernanzaPureHelpers';

type Entrada = {
  endpointId: string;
  actorTsaJwt: string;
  reglasIniciales: ReglaOption[];
  saFilterByEndpoint: Record<string, string>;
  tenantFilterByEndpoint: Record<string, string>;
  ruleCatalog: Record<string, any>;
  loadingData: boolean;
  permiteReglaDiosEnActualizarReglasGlobales: (saId?: string) => boolean;
  actualizarReglasGlobalesSoloLectura: () => boolean;
  getTenantGlobalesOpcionesPorSaActualizar: (saId: string) => Array<{ id: string; label: string }>;
  getFieldValue: (endpointId: string, fieldName: string) => string;
  findReglaJerarquiaPorSa: (saId: string, mapa: undefined, endpointId: string) => any;
  reglaSinTenantGlobalMaterializado: (regla: any) => boolean;
  resolveSaJerarquiaMetasVisibles: (endpointId: string) => any;
};

export function estadoReglaActualizar({
  endpointId,
  actorTsaJwt,
  reglasIniciales,
  saFilterByEndpoint,
  tenantFilterByEndpoint,
  ruleCatalog,
  loadingData,
  permiteReglaDiosEnActualizarReglasGlobales,
  actualizarReglasGlobalesSoloLectura,
  getTenantGlobalesOpcionesPorSaActualizar,
  getFieldValue,
  findReglaJerarquiaPorSa,
  reglaSinTenantGlobalMaterializado,
  resolveSaJerarquiaMetasVisibles,
}: Entrada) {
  let reglasFiltradas = reglasIniciales;
  const saSel = String(
    saFilterByEndpoint[endpointId] || actorTsaJwt || '',
  ).trim();
  if (!permiteReglaDiosEnActualizarReglasGlobales(saSel)) {
    reglasFiltradas = reglasFiltradas.filter((regla) => {
      const doc = ruleCatalog[regla.id];
      return doc?.securityPlatform !== true;
    });
  }
  const tenantFiltro = tenantFilterByEndpoint[endpointId] || '';
  const soloLecturaActualizarGlobales = actualizarReglasGlobalesSoloLectura();
  const opcionesTenantGlobal = saSel
    ? getTenantGlobalesOpcionesPorSaActualizar(saSel)
    : [];
  const reglaCargadaId = getFieldValue(endpointId, 'x-regla-id').trim();
  const reglaPorSa = soloLecturaActualizarGlobales
    ? undefined
    : (saSel ? findReglaJerarquiaPorSa(saSel, undefined, endpointId) : undefined);
  if (reglaPorSa?.id && !reglasFiltradas.some((regla) => regla.id === reglaPorSa.id)) {
    // La recarga por SA actualiza ruleCatalog antes que el índice resumido `reglas`.
    // Mantener la regla encontrada como opción evita mostrar un falso "no hay regla".
    reglasFiltradas = [reglaPorSa, ...reglasFiltradas];
  }
  const reglaCargadaDoc = reglaCargadaId ? ruleCatalog[reglaCargadaId] : null;
  const docReglaSa = reglaCargadaDoc
    || (reglaPorSa ? ruleCatalog[reglaPorSa.id] : null);
  const esReglaDiosSaSinTg = Boolean(
    !soloLecturaActualizarGlobales
    && docReglaSa?.securityPlatform === true
    && reglaSinTenantGlobalMaterializado(docReglaSa),
  );
  // Se calcula y no se usa (ya ocurría en el componente); se conserva para no alterar las llamadas.
  const modoSaSinTg = Boolean(
    !soloLecturaActualizarGlobales
    && docReglaSa
    && reglaSinTenantGlobalMaterializado(docReglaSa),
  );
  const tenantComboBloqueado =
    !saSel ||
    (!loadingData && opcionesTenantGlobal.length === 0 && !modoSaSinTg);
  const saOpciones = resolveSaJerarquiaMetasVisibles(endpointId);
  return {
    saSel,
    reglasFiltradas,
    tenantFiltro,
    soloLecturaActualizarGlobales,
    opcionesTenantGlobal,
    reglaCargadaId,
    reglaPorSa,
    modoSaSinTg,
    tenantComboBloqueado,
    saOpciones,
  };
}

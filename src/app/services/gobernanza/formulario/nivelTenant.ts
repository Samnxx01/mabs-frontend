/**
 * Estado de un selector de «crear/actualizar tenant» según el nivel de generación elegido y el alcance del actor,
 * movido tal cual desde GobernanzaFormFieldsInner (§ Componentes sin lógica).
 */
import { esActorDiosRaizPorPrimeraFila, filtrarNivelesPorScope, opcionesRolSegunBloqueoDios } from '@/app/services/gobernanza/reglasRolDios';
import { valoresSeparadosPorComa } from '@/app/services/gobernanza/formulario/camposTenant';
import { esRolDiosRecortado } from '@/app/utils/esDios';
import {
  esNvl12ParametrosResueltosDesdeJwt,
  resolverNvlGeneracionMeta,
  type GenericSelectOption,
} from '@/app/services/gobernanza/support/parametrosGobernanzaPureHelpers';
import { esEndpointCreacionSaDocumento } from '@/app/services/gobernanza/support/tenantSuperAdminInsertEndpoints';
import { mergeSelectOptionForValue } from '@/app/services/gobernanza/support/tenantGlobalSelectHelpers';

const CAMPOS_SELECTOR_TENANT = ['tipo_tenant', 'ownerType', 'nvlGeneracionTenant', 'apisDominios', 'apis', 'accionesUsu', 'rolesMabs', 'rolGlobal', 'coporativo', 'tenantGlobalRef'];

/** El campo de este formulario se pinta con los selectores de tenant. */
export const usaSelectoresDeTenant = (endpointId: string, fieldName: string): boolean =>
  (
    endpointId === 'tenant-crear-global-usuario' ||
    endpointId === 'tenant-crear-global-admin' ||
    esEndpointCreacionSaDocumento(endpointId) ||
    endpointId === 'tenant-actualizar-global' ||
    endpointId === 'tenant-global-actualizar-propio'
  ) &&
  CAMPOS_SELECTOR_TENANT.includes(fieldName);

/** Datos del actor tenant global que consulta el selector (forma abierta: el servidor puede añadir campos). */
type ActorTenantGlobal = {
  corporativoJerarquiaAutoId?: unknown;
  tenantSuperAdminId?: unknown;
  tenantGlobalId?: unknown;
  rol?: unknown;
} | null | undefined;

type Entrada = {
  endpointId: string;
  field: { name: string };
  tenantGlobalSelects: Record<string, GenericSelectOption[]>;
  actorEsTenantGlobalScope: () => boolean;
  actorEsTenantCorporativoScope: () => boolean;
  actorEsTenantSuperAdmin: () => boolean;
  getFieldValue: (endpointId: string, fieldName: string) => string;
  saJerarquiaConCorporativo: boolean;
  tenantGlobalActor: ActorTenantGlobal;
  jerarquiaSaCounters: Array<{ tenantSuperAdminId?: unknown; codigoPadre?: unknown }>;
  tenantActualizarLabelsRef: { current: Record<string, string | undefined> };
  loadingData: boolean;
  tenantActualizarPrefillLoading: boolean;
};

/**
 * `oculto`: el campo no se pinta. `autoCorpLabel`: el corporativo lo resuelve la jerarquía y solo se informa.
 * En otro caso devuelve opciones, bloqueos y banderas del selector.
 */
export function estadoSelectorTenant({
  endpointId,
  field,
  tenantGlobalSelects,
  actorEsTenantGlobalScope,
  actorEsTenantCorporativoScope,
  actorEsTenantSuperAdmin,
  getFieldValue,
  saJerarquiaConCorporativo,
  tenantGlobalActor,
  jerarquiaSaCounters,
  tenantActualizarLabelsRef,
  loadingData,
  tenantActualizarPrefillLoading,
}: Entrada) {
  const options = field.name === 'rolGlobal'
    ? (tenantGlobalSelects.rolesGlobales || [])
    : (tenantGlobalSelects[field.name] || []);
  const actorEsTenantGlobal = actorEsTenantGlobalScope();
  const actorEsTenantCorporativo = actorEsTenantCorporativoScope();
  const selectedNvl = getFieldValue(endpointId, 'nvlGeneracionTenant').trim();
  const selectedNvlOpt = (tenantGlobalSelects.nvlGeneracionTenant || []).find((opt) => opt.id === selectedNvl);
  const nvlLabel = selectedNvlOpt?.label || '';
  const nvlMeta = (selectedNvlOpt as GenericSelectOption & { meta?: Record<string, string> })?.meta;
  const nvlResolved = resolverNvlGeneracionMeta(selectedNvlOpt);
  const _nvlMetaNum = String(nvlMeta?.nvl ?? '').trim(); void _nvlMetaNum;
  const _nvlTexto = String(nvlLabel).toLowerCase(); void _nvlTexto;
  const nvlMetaEsCero = nvlResolved.esLibre;
  const nvlEsLibre = nvlResolved.esLibre;
  const nvlEsTenantGlobal = nvlResolved.esTenantGlobal;
  const nvlEsTenantCorporativo = nvlResolved.esTenantCorporativo;
  /**
   * NVL 0 (LIBRE/DIOS): corporativo solo si scope tenantSuperAdmin — jerarquía/secuencia las resuelve el backend.
   * NVL 1/2: si el SA ya tiene corporativo en counters → no pedir selector; si no → listar opciones.
   */
  const nvlPermiteCorporativo =
    nvlEsTenantGlobal ||
    nvlEsTenantCorporativo ||
    (nvlMetaEsCero && actorEsTenantSuperAdmin());
  const corporativoResueltoJerarquiaSa =
    esNvl12ParametrosResueltosDesdeJwt(
      endpointId,
      selectedNvl,
      tenantGlobalSelects.nvlGeneracionTenant || [],
      saJerarquiaConCorporativo,
      actorEsTenantSuperAdmin(),
    );

  if (field.name === 'tipo_tenant' && corporativoResueltoJerarquiaSa) {
    return { oculto: true as const };
  }

  if (field.name === 'coporativo' && corporativoResueltoJerarquiaSa) {
    const autoCorpId =
      String(tenantGlobalActor?.corporativoJerarquiaAutoId || '').trim() ||
      String(getFieldValue(endpointId, 'coporativo') || '').trim() ||
      (tenantGlobalSelects.coporativo?.length === 1
        ? String(tenantGlobalSelects.coporativo[0]?.id || '').trim()
        : '');
    const autoCorpLabel =
      tenantGlobalSelects.coporativo?.find((o) => o.id === autoCorpId)?.label || autoCorpId;
    if (!autoCorpLabel) return { oculto: true as const };
    return { oculto: false as const, autoCorpLabel };
  }
  const actorEsTenantSuperAdminScope = actorEsTenantSuperAdmin();
  const actorEsTenantGlobalPuro = actorEsTenantGlobal && !actorEsTenantSuperAdminScope;
  const actorSaId = String(tenantGlobalActor?.tenantSuperAdminId || '').trim();
  const actorCounter = jerarquiaSaCounters.find(
    (row) => String(row?.tenantSuperAdminId || '').trim() === actorSaId,
  );
  const actorEsDiosRaiz = esActorDiosRaizPorPrimeraFila(tenantGlobalActor?.rol, actorCounter);
  const nvlBloqueaRolDios =
    !actorEsDiosRaiz &&
    endpointId !== 'tenant-crear-global-usuario' &&
    (nvlEsTenantGlobal || nvlEsTenantCorporativo);
  const opcionesRolesPorNivel = field.name === 'rolesMabs'
    ? (tenantGlobalSelects.rolesMabs || [])
    : options;
  const optionsRoles = field.name === 'rolesMabs'
    ? opcionesRolSegunBloqueoDios(opcionesRolesPorNivel, nvlBloqueaRolDios)
    : opcionesRolesPorNivel;
  const ownerTypeBloqueadoPorScope =
    (endpointId === 'tenant-actualizar-global' || endpointId === 'tenant-global-actualizar-propio') &&
    field.name === 'ownerType' &&
    !actorEsTenantSuperAdmin();
  const optionsNivelPorScope =
    field.name === 'nvlGeneracionTenant'
      ? filtrarNivelesPorScope(options, {
          // NVL 0 (acceso libre) solo lo ve el rol DIOS.
          esDios: esRolDiosRecortado(tenantGlobalActor?.rol),
          esTenantSuperAdmin: actorEsTenantSuperAdmin,
          esTenantGlobal: actorEsTenantGlobal,
          esTenantCorporativo: actorEsTenantCorporativo,
        })
      : options;
  const optionsFiltradas = field.name === 'coporativo'
    ? endpointId === 'tenant-crear-global-usuario'
      ? options
      : nvlPermiteCorporativo
        ? options
        : []
    : field.name === 'nvlGeneracionTenant'
    ? optionsNivelPorScope
    : field.name === 'tenantGlobalRef'
    ? endpointId === 'tenant-crear-global-usuario'
      ? actorEsTenantSuperAdminScope || actorEsTenantGlobal
        ? options
        : []
      : nvlEsTenantCorporativo
        ? options
        : []
    : optionsRoles;
  const disabled =
    field.name === 'coporativo'
      ? endpointId === 'tenant-crear-global-usuario'
        ? false
        : corporativoResueltoJerarquiaSa
          ? true
          : !selectedNvl || !nvlPermiteCorporativo
      : field.name === 'tenantGlobalRef'
      ? endpointId === 'tenant-crear-global-usuario'
        ? actorEsTenantGlobalPuro
        : !selectedNvl || !nvlEsTenantCorporativo || actorEsTenantGlobalPuro
      : ownerTypeBloqueadoPorScope
      ? true
      : false;
  const isAccionUsuarioMulti =
    field.name === 'accionesUsu' &&
    (
      endpointId === 'tenant-crear-global-usuario' ||
      esEndpointCreacionSaDocumento(endpointId) ||
      endpointId === 'tenant-actualizar-global' ||
      endpointId === 'tenant-global-actualizar-propio'
    );
  const selectedMultiValues = isAccionUsuarioMulti
    ? valoresSeparadosPorComa(getFieldValue(endpointId, field.name))
    : [];
  const currentFieldValue = getFieldValue(endpointId, field.name);
  const prefillLabels = tenantActualizarLabelsRef.current;
  const optionsRender =
    (endpointId === 'tenant-actualizar-global' || endpointId === 'tenant-global-actualizar-propio') &&
    ['tipo_tenant', 'apisDominios', 'rolesMabs', 'rolGlobal', 'nvlGeneracionTenant'].includes(field.name)
      ? mergeSelectOptionForValue(optionsFiltradas, currentFieldValue, prefillLabels[field.name])
      : optionsFiltradas;
  const selectsLoading =
    loadingData ||
    ((endpointId === 'tenant-actualizar-global' || endpointId === 'tenant-global-actualizar-propio') &&
      tenantActualizarPrefillLoading);

  return {
    oculto: false as const,
    autoCorpLabel: undefined,
    actorEsTenantSuperAdminScope,
    actorEsTenantGlobalPuro,
    nvlMetaEsCero,
    nvlEsLibre,
    nvlEsTenantGlobal,
    nvlEsTenantCorporativo,
    ownerTypeBloqueadoPorScope,
    disabled,
    isAccionUsuarioMulti,
    selectedMultiValues,
    optionsRender,
    selectsLoading,
  };
}

/** Valores que se limpian o fijan al cambiar el nivel de generación, en el orden en que deben aplicarse. */
export const camposAlCambiarNivel = (
  nvlOptions: GenericSelectOption[],
  nivelElegido: string,
  actorEsTenantGlobalPuro: boolean,
  tenantGlobalActor: ActorTenantGlobal,
): Array<[string, string]> => {
  const nextOpt = nvlOptions.find((opt) => opt.id === nivelElegido);
  const nextNvl = resolverNvlGeneracionMeta(nextOpt);
  const cambios: Array<[string, string]> = [['coporativo', '']];
  if (actorEsTenantGlobalPuro && nextNvl.esTenantCorporativo) {
    const autoRef = String(tenantGlobalActor?.tenantGlobalId || '').trim();
    cambios.push(['tenantGlobalRef', autoRef]);
  } else {
    cambios.push(['tenantGlobalRef', '']);
  }
  if (nextNvl.esLibre) cambios.push(['ownerType', '']);
  return cambios;
};

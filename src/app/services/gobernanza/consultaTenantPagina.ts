/** Qué consulta por tenant ofrece cada página de Gobernanza y con qué tenant se abre. Funciones puras. */
import { GOBERNANZA_TIPO_SECTION_PERMISOS_SA, GOBERNANZA_TIPO_SECTION_REGLAS_SA } from '@/app/config/gobernanza/support/gobernanzaTipoSectionConstants';
import { TENANT_SUPERADMIN_SCOPE_PREFIX } from '@/app/services/gobernanza/support/parametrosGobernanzaConstants';

export type TipoConsultaTenant = 'configuracion' | 'reglas' | 'herencias';

/** Nulo cuando la página no ofrece consulta por tenant SuperAdmin. */
export function tipoConsultaTenant(tipoSection: string | null | undefined, esModuloTenant: boolean): TipoConsultaTenant | null {
  if (esModuloTenant) return 'configuracion';
  if (tipoSection === GOBERNANZA_TIPO_SECTION_REGLAS_SA) return 'reglas';
  return tipoSection === GOBERNANZA_TIPO_SECTION_PERMISOS_SA ? 'herencias' : null;
}

/** Id del SuperAdmin elegido en el campo de alcance; vacío si lo elegido es un tenant global. */
export function saDeAlcanceElegido(valor: string): string {
  return valor.startsWith(TENANT_SUPERADMIN_SCOPE_PREFIX) ? valor.slice(TENANT_SUPERADMIN_SCOPE_PREFIX.length).trim() : '';
}

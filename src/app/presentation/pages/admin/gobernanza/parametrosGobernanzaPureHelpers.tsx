import { TENANT_SUPERADMIN_SCOPE_PREFIX } from '@/app/services/gobernanza/support/parametrosGobernanzaConstants';
import { isTenantSuperAdminScopeOption,SaJerarquiaMeta,TenantGlobal } from '@/app/services/gobernanza/support/parametrosGobernanzaPureHelpers';
import { formatSaJerarquiaOptionLabel } from '@/app/services/gobernanza/support/saJerarquiaLabels';
import React from 'react';
export * from '@/app/services/gobernanza/support/parametrosGobernanzaPureHelpers';

// ---------------------------------------------------------------------------
// Tipos locales compartidos entre las funciones puras y el componente principal
// ---------------------------------------------------------------------------






/** tipoContexto: `view` = interfaz tenant global; `api` = contexto API (excluido en reglas globales). */












// ---------------------------------------------------------------------------
// Funciones helper puras (sin hooks, sin estado React)
// ---------------------------------------------------------------------------

/** Cambia si recurso/acciones o metadatos de cualquier regla cambian (no solo la cantidad de claves). */


/** Regla de plataforma por tenantSuperAdmin en GET listar reglas: prioriza securityPlatform true (histórico), luego false. */




/** Reglas cuyo arreglo `generacionTenatGlobales` referencia el tenantSuperAdmin (listar en herencia asociada como respaldo). */




/** NVL desde meta del select (generacionglobalnvlrolesconfigs) + etiqueta de respaldo. */


/** NVL 1/2 + SA con corporativo en counters JWT: tipo_tenant y corporativo se resuelven solos. */












// Recorre TODOS los descendientes del nodo (sin filtrar por tipoNodo)




/**
 * Etiqueta de acción desde `etiquetas` (a veces llega poblado como objeto en vez de string).
 * Evita `[object Object]`: solo usa `etiquetas` si es un string real, si no cae al fallback.
 */


/** ID de vista/acción desde ref API (ObjectId, iud UUID u objeto poblado). Evita `[object Object]`. */






/** Vista materializada en countertiponodorutas (formulario / subformulario). */


/** IDs de refs en regla (recurso, accionesUsu, permisos) sin `[object Object]`. */






/** Comprueba si un id de nodo/vista coincide con alguna entrada del catálogo (ObjectId ↔ iud). */












/** Vistas del catálogo (regla/herencia) asignadas a una suite por id o path en el árbol de rutas. */


/** Vistas del catálogo dentro de un módulo (por id/path en árbol de rutas). */




























/** ID público en query: mantener iud UUID u ObjectId legacy sin fabricar IDs parciales. */


/** Agrupa el combo TG/SA: ramas SuperAdmin vs tenants globales. */
export function renderTenantGlobalSelectOptionGroups(
  tenantOptions: TenantGlobal[],
  saMetas: SaJerarquiaMeta[] = [],
): React.ReactNode {
  const saOpts = tenantOptions.filter((t) => isTenantSuperAdminScopeOption(String(t.id || '')));
  const tgOpts = tenantOptions.filter((t) => !isTenantSuperAdminScopeOption(String(t.id || '')));
  const metaById = new Map(saMetas.map((m) => [String(m.id), m]));
  return (
    <>
      {saOpts.length > 0 ? (
        <optgroup label="Ramas Tenant SuperAdmin">
          {saOpts.map((t) => {
            const saId = t.id.slice(TENANT_SUPERADMIN_SCOPE_PREFIX.length);
            const meta = metaById.get(saId);
            const label = meta ? formatSaJerarquiaOptionLabel(meta) : t.label;
            return (
              <option key={t.id} value={t.id}>
                {label}
              </option>
            );
          })}
        </optgroup>
      ) : null}
      {tgOpts.length > 0 ? (
        <optgroup label="Tenants globales (TG bajo una rama SA)">
          {tgOpts.map((t) => (
            <option key={t.id} value={t.id}>
              {t.label}
            </option>
          ))}
        </optgroup>
      ) : null}
    </>
  );
}

/**
 * SuperAdmin (Mongo) asociado al valor del select "tenant global": opción __tsa_scope__ (SA explícito)
 * o tenant global real vía `tenantGlobales` (y padre tenantGlobalAdmin si hace falta), con respaldo al JWT.
 */




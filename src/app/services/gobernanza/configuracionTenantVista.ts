/**
 * Configuración guardada de un tenant SuperAdmin, lista para leer: nombres en lugar de ids.
 * Función pura: sin React, HTTP ni estado.
 */
import { SIN_NOMBRE, filasDeDocumento, type FilaResultado } from '@/app/services/gobernanza/resultadoOperacionVista';
import type { OpcionAltaTenant } from '@/app/services/gobernanza/altaTenantResultadoVista';
import type { TenantGlobalFormularioDetalle } from '@/app/services/gobernanza/support/tenantGlobalSelectHelpers';
import type { SaJerarquiaMeta } from '@/app/services/gobernanza/support/parametrosGobernanzaPureHelpers';

type Selects = Record<string, OpcionAltaTenant[]>;

/** Añade el nombre que envía el backend solo para los ids que no están en el catálogo de la pantalla. */
function conNombre(opciones: OpcionAltaTenant[] = [], id: string | undefined, label: string | undefined): OpcionAltaTenant[] {
  const nombre = String(label || '').trim();
  if (!id || !nombre || nombre === '-' || opciones.some((opcion) => opcion.id === id)) return opciones;
  return [...opciones, { id, label: nombre }];
}

/**
 * @param detalle Respuesta de `GET …/tenant/superadmin/:id/formulario`.
 * @param selects Catálogos ya cargados en la pantalla.
 * @param meta Datos de jerarquía del tenant, si la pantalla los tiene.
 */
export function construirConfiguracionTenant(detalle: TenantGlobalFormularioDetalle, selects: Selects, meta?: SaJerarquiaMeta): FilaResultado[] {
  // El primero de la lista es el dominio principal guardado en el tenant; `apisDominios` puede ser el del corporativo.
  const guardados = Array.isArray(detalle.apisDominiosIds) ? detalle.apisDominiosIds : [];
  const principal = guardados[0] || (Array.isArray(detalle.apisDominiosIds) ? '' : detalle.apisDominios);
  const corporativo = detalle.apisDominios && detalle.apisDominios !== principal ? detalle.apisDominios : '';
  const catalogos: Selects = {
    ...selects,
    tipo_tenant: conNombre(selects.tipo_tenant, detalle.tipo_tenant, detalle.labels?.tipo_tenant),
    rolesMabs: conNombre(selects.rolesMabs, detalle.rolesMabs, detalle.labels?.rolesMabs),
    apisDominios: conNombre(selects.apisDominios, principal, detalle.labels?.apisDominios),
  };
  const filas = filasDeDocumento({
    codigoPadre: meta?.codigoPadre || meta?.counterJerarquia?.codigoPadre || 'Ninguno (tenant raíz)',
    tipo_tenant: detalle.tipo_tenant,
    rolesMabs: detalle.rolesMabs,
    apisDominios: principal,
    apisDominiosIds: guardados,
    accionesUsu: detalle.accionesUsu,
  }, catalogos);
  const [dominioCorporativo] = filasDeDocumento({ apisDominios: corporativo }, catalogos);
  return [
    { etiqueta: 'Código', valores: [String(meta?.codigoJerarquia || meta?.counterJerarquia?.codigoJerarquia || '').trim()] },
    // Sin datos de jerarquía no se afirma que sea raíz.
    ...(meta ? filas : filas.filter((fila) => fila.etiqueta !== 'Depende de')),
    { etiqueta: 'Dominio del corporativo', valores: (dominioCorporativo?.valores ?? []).map((v) => (v === SIN_NOMBRE ? 'No figura entre los dominios activos' : v)) },
    { etiqueta: 'Corporativo', valores: [String(meta?.coporativoNombre || '').trim()] },
    { etiqueta: 'Responsable', valores: [String(meta?.usuarioNombre || meta?.usuarioCorreo || '').trim()] },
  ]
    .map((fila) => ({ ...fila, valores: fila.valores.filter(Boolean) }))
    .filter((fila) => fila.valores.length > 0);
}

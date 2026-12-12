/**
 * Reglas puras del diálogo «alcance multinivel»: unión de las fuentes de tenants, ruta de cada tenant,
 * agrupación por TenantSuperAdmin y detección de cambios.
 */
import {
  describeTenantSuperAdminOption,
  type TenantGlobalNode,
  type getJerarquiaUsuarios,
  type getTenantsGlobalRegistro,
  type getTenantsSuperAdmin,
} from '@/app/services/tenantUsuariosService';
import { adminEntityId, adminEntityIdForPath } from '@/app/utils/adminEntityId';

export type AlcanceMultinivel = 'VER' | 'EDITAR' | 'TOTAL';

export const ALCANCES: { value: AlcanceMultinivel; label: string }[] = [
  { value: 'VER', label: 'Solo visualizar' },
  { value: 'EDITAR', label: 'Visualizar y editar' },
  { value: 'TOTAL', label: 'Total (editar, crear y eliminar)' },
];
export const ALCANCE_LABEL = Object.fromEntries(ALCANCES.map((a) => [a.value, a.label])) as Record<AlcanceMultinivel, string>;

export type TipoTenant = 'SA' | 'TG';

export interface FilaTenant {
  tipo: TipoTenant;
  id: string;
  label: string;
  detalle: string;
  /** TenantSuperAdmin al que pertenece (solo TG). */
  saId: string | null;
  actual: AlcanceMultinivel | null;
  nuevo: AlcanceMultinivel | null;
  /** Sin lectura del alcance vigente (p. ej. sin permiso): se puede asignar igualmente. */
  sinLectura?: boolean;
}

/** Endpoint de parametrización del tenant de la fila. */
export const rutaAlcance = (fila: Pick<FilaTenant, 'tipo' | 'id'>): string =>
  `/api/governance/parametrizacion/${fila.tipo === 'SA' ? 'superadmin' : 'global'}/${adminEntityIdForPath(fila.id)}`;

/** Alcance que aplica cuando el backend no tiene parametrización propia. */
export const alcancePorDefecto = (tipo: TipoTenant): AlcanceMultinivel => (tipo === 'SA' ? 'TOTAL' : 'VER');

/**
 * Une las distintas fuentes de tenants sin repetidos, conservando los datos más completos.
 * Ninguna fuente sola trae todos los tenants (el árbol omite SA sin TG, etc.).
 */
export function unirFuentesDeTenants(
  jerarquia: Awaited<ReturnType<typeof getJerarquiaUsuarios>> | null,
  sas: Pick<Awaited<ReturnType<typeof getTenantsSuperAdmin>>, 'tenants'>,
  tgsRegistro: Pick<Awaited<ReturnType<typeof getTenantsGlobalRegistro>>, 'tenantsGlobales'>,
): FilaTenant[] {
  const porId = new Map<string, FilaTenant>();
  const agregar = (fila: FilaTenant): void => {
    const previa = porId.get(`${fila.tipo}:${fila.id}`);
    // Se conservan los datos más completos (etiqueta y SA) de las distintas fuentes.
    porId.set(`${fila.tipo}:${fila.id}`, previa
      ? { ...previa, saId: previa.saId ?? fila.saId, detalle: previa.detalle || fila.detalle }
      : fila);
  };

  sas.tenants.forEach((sa) => {
    const id = adminEntityId(sa);
    if (!id) return;
    const { primary, principalLine } = describeTenantSuperAdminOption(sa, { ocultarRamaJerarquia: true });
    agregar({ tipo: 'SA', id, label: primary, detalle: principalLine, saId: null, actual: null, nuevo: null });
  });

  const nodos: TenantGlobalNode[] = [];
  const recoger = (lista: TenantGlobalNode[]): void => lista.forEach((n) => {
    nodos.push(n);
    recoger(n.subTenantGlobales ?? []);
  });
  recoger(jerarquia?.tenantsGlobales ?? []);
  (jerarquia?.superAdminTree ?? []).forEach((n) => recoger(n.tenantsGlobales ?? []));

  nodos.forEach((nodo) => {
    const sa = nodo.tenantSuperAdmin;
    const saId = sa?.iud ?? null;
    if (sa?.iud) {
      agregar({
        tipo: 'SA',
        id: sa.iud,
        label: sa.corporativoPerfil?.razon_social ?? sa.corporativoPerfil?.titulo ?? `SuperAdmin ${sa.codigoJerarquia ?? sa.iud}`,
        detalle: sa.codigoJerarquia ?? '',
        saId: null,
        actual: null,
        nuevo: null,
      });
    }
    if (nodo.tenantGlobal) {
      const id = adminEntityId(nodo.tenantGlobal);
      agregar({
        tipo: 'TG',
        id,
        label: nodo.tenantGlobal.razon_social ?? nodo.tenantGlobal.titulo ?? id,
        detalle: nodo.tenantGlobal.nit_ruc_rtn ?? '',
        saId,
        actual: null,
        nuevo: null,
      });
    }
  });

  tgsRegistro.tenantsGlobales.forEach((tg) => {
    const id = adminEntityId(tg);
    if (!id) return;
    agregar({
      tipo: 'TG',
      id,
      label: tg.coporativo?.razon_social ?? tg.coporativo?.titulo ?? tg.codigoJerarquia ?? id,
      detalle: tg.codigoJerarquia ?? '',
      saId: adminEntityId(tg.tenantSuperAdmin) || null,
      actual: null,
      nuevo: null,
    });
  });

  return [...porId.values()];
}

/** Cambia el alcance propuesto de una sola fila. */
export const cambiarAlcanceDeFila = (filas: FilaTenant[], tipo: TipoTenant, id: string, valor: AlcanceMultinivel): FilaTenant[] =>
  filas.map((f) => (f.tipo === tipo && f.id === id ? { ...f, nuevo: valor } : f));

/** Un SA aplica el mismo alcance a todos sus TenantGlobal (además del suyo propio). */
export const cambiarAlcanceDeSaYSusTg = (filas: FilaTenant[], saId: string, valor: AlcanceMultinivel): FilaTenant[] =>
  filas.map((f) => ((f.tipo === 'SA' && f.id === saId) || (f.tipo === 'TG' && f.saId === saId)
    ? { ...f, nuevo: valor }
    : f));

/** Agrupa por SA aplicando la búsqueda; los TG sin SA visible quedan aparte. */
export function agruparTenants(filas: FilaTenant[], busqueda: string) {
  const q = busqueda.trim().toLowerCase();
  const coincide = (f: FilaTenant): boolean => !q || `${f.label} ${f.detalle}`.toLowerCase().includes(q);
  const sas = filas.filter((f) => f.tipo === 'SA');
  const tgs = filas.filter((f) => f.tipo === 'TG');
  const conSa = sas.map((sa) => ({ sa, tgs: tgs.filter((t) => t.saId === sa.id) }));
  const huerfanos = tgs.filter((t) => !t.saId || !sas.some((s) => s.id === t.saId));
  return {
    conSa: conSa
      .map((g) => ({ sa: g.sa, tgs: g.tgs, saCoincide: coincide(g.sa), tgsVisibles: g.tgs.filter(coincide) }))
      .filter((g) => g.saCoincide || g.tgsVisibles.length > 0),
    huerfanos: huerfanos.filter(coincide),
  };
}

/** Filas con un alcance distinto al vigente. */
export const filasConCambios = (filas: FilaTenant[]): FilaTenant[] =>
  filas.filter((f) => f.nuevo !== null && f.nuevo !== f.actual);

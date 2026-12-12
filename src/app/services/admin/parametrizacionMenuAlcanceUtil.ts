/**
 * Reglas puras del alcance de los tags de menú: selección de tenants en el formulario y etiqueta de alcance.
 */

interface SeleccionAlcance {
  tagTenantSuperAdminIds: string[];
  tagTenantGlobalIds: string[];
  tagTenantCorporativoId: string | null;
}

/** Añade o quita un id sin duplicarlo. */
const alternarId = (ids: string[], id: string, checked: boolean): string[] =>
  checked ? [...ids.filter((x) => x !== id), id] : ids.filter((x) => x !== id);

/** Marca o desmarca un SuperAdmin. */
export const alternarSuperAdminDeTag = <F extends SeleccionAlcance>(form: F, id: string, checked: boolean): F => ({
  ...form,
  tagTenantSuperAdminIds: alternarId(form.tagTenantSuperAdminIds, id, checked),
});

/** TenantGlobal propio (única opción): al desmarcarlo se quita el corporativo. */
export const alternarTenantGlobalPropioDeTag = <F extends SeleccionAlcance>(form: F, id: string, checked: boolean): F => ({
  ...form,
  tagTenantGlobalIds: alternarId(form.tagTenantGlobalIds, id, checked),
  tagTenantCorporativoId: checked ? form.tagTenantCorporativoId : null,
});

/** Marca o desmarca un TenantGlobal; sin ninguno se quita el corporativo. */
export const alternarTenantGlobalDeTag = <F extends SeleccionAlcance>(form: F, id: string, checked: boolean): F => {
  const next = alternarId(form.tagTenantGlobalIds, id, checked);
  return {
    ...form,
    tagTenantGlobalIds: next,
    tagTenantCorporativoId: next.length === 0 ? null : form.tagTenantCorporativoId,
  };
};

/** Campos de alcance de un tag guardado (documentos nuevos o legacy). */
export interface TagConAlcance {
  tenantSuperAdminIds?: string[] | null;
  tenantSuperAdminId?: string | null;
  tenantGlobalIds?: string[] | null;
  tenantGlobalId?: string | null;
  tenantCorporativoId?: string | null;
  scope?: {
    tenantSuperAdminIds?: string[] | null;
    tenantSuperAdminId?: string | null;
    tenantGlobalIds?: string[] | null;
    tenantGlobalId?: string | null;
    tenantCorporativoId?: string | null;
  } | null;
}

const listaDeIds = (
  directos: string[] | null | undefined,
  enScope: string[] | null | undefined,
  unico: string | null | undefined,
): string[] => {
  if (Array.isArray(directos) && directos.length > 0) return directos;
  if (Array.isArray(enScope) && enScope.length > 0) return enScope;
  return unico ? [String(unico)] : [];
};

/** Texto y estilo de la insignia de alcance de un tag. */
export const insigniaAlcanceTag = (tag: TagConAlcance): { variant: 'secondary' | 'outline'; texto: string } => {
  const saIds = listaDeIds(tag.tenantSuperAdminIds, tag.scope?.tenantSuperAdminIds, tag.tenantSuperAdminId || tag.scope?.tenantSuperAdminId);
  const globalIds = listaDeIds(tag.tenantGlobalIds, tag.scope?.tenantGlobalIds, tag.tenantGlobalId || tag.scope?.tenantGlobalId);
  const hasSuper = saIds.filter(Boolean).length > 0;
  const hasGlobal = globalIds.filter(Boolean).length > 0;
  const hasCorp = !!(tag.tenantCorporativoId || tag.scope?.tenantCorporativoId);
  const outline = (texto: string) => ({ variant: 'outline' as const, texto });
  if (!hasSuper && !hasGlobal && !hasCorp) return { variant: 'secondary', texto: 'General' };
  if (hasSuper && !hasGlobal && !hasCorp) return outline('Solo SuperAdmin');
  if (hasSuper && hasGlobal && hasCorp) return outline('SuperAdmin + Global + Corporativo');
  if (hasSuper && hasGlobal && !hasCorp) return outline('Global + SuperAdmin');
  if (!hasSuper && hasGlobal && hasCorp) return outline('Global + Corporativo');
  if (hasGlobal) return outline(globalIds.length > 1 ? 'Multi-Global' : 'Solo Global');
  if (hasCorp) return outline('Solo Corporativo');
  return { variant: 'secondary', texto: 'General' };
};

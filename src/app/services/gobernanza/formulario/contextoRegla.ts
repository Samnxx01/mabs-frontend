/** Opciones del selector de contexto de una regla, movidas tal cual desde GobernanzaFormFieldsInner. */
import {
  idsPermisoRefsCoinciden,
  normalizePermisoRefId,
  resolveContextoIdFromRegla,
  type ContextOption,
} from '@/app/services/gobernanza/support/parametrosGobernanzaPureHelpers';

/**
 * En reglas de tenant global solo se ofrecen contextos «view»; el contexto de la regla cargada y el ya elegido
 * se añaden aunque no estén en la lista.
 */
export function opcionesContextoRegla({ endpointId, fieldName, contextos, getFieldValue, ruleCatalog }: {
  endpointId: string;
  fieldName: string;
  contextos: ContextOption[];
  getFieldValue: (endpointId: string, fieldName: string) => string;
  ruleCatalog: Record<string, unknown>;
}) {
  const soloContextoViewTenant =
    endpointId === 'tenant-crear-global-reglas' || endpointId === 'tenant-actualizar-global-reglas';
  const opcionesBase = soloContextoViewTenant
    ? contextos.filter((c) => String(c.tipoContexto || '').toLowerCase() === 'view')
    : contextos;
  const ctxRaw = getFieldValue(endpointId, fieldName).trim();
  const ruleIdCtx = getFieldValue(endpointId, 'x-regla-id').trim();
  const ruleCtx = ruleIdCtx ? ruleCatalog[ruleIdCtx] : null;
  const ctxDesdeRegla = ruleCtx ? resolveContextoIdFromRegla(ruleCtx, contextos) : '';
  const opcionesCtx = [...opcionesBase];
  const ensureCtxOption = (id: string) => {
    const norm = normalizePermisoRefId(id);
    if (!norm) return;
    if (opcionesCtx.some((c) => c.id === norm || idsPermisoRefsCoinciden(c.id, norm))) return;
    opcionesCtx.push({ id: norm, label: `Contexto regla | ${norm}`, tipoContexto: 'view' });
  };
  if (ctxDesdeRegla) ensureCtxOption(ctxDesdeRegla);
  if (ctxRaw) ensureCtxOption(ctxRaw);
  const ctxResolved =
    opcionesCtx.find((c) => c.id === ctxRaw || idsPermisoRefsCoinciden(c.id, ctxRaw))?.id ||
    ctxDesdeRegla ||
    ctxRaw;
  return { soloContextoViewTenant, opcionesCtx, ctxResolved };
}

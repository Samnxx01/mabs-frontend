import { isOpaqueDocumentId, normalizePublicIdForApi } from '@/app/utils/entityPublicId';
import { type PoliticaRuntime, type PoliticaRuntimeCatalogoCategoria, type PoliticaRuntimeCatalogoItem, type PoliticaRuntimeComportamientoCatalogoItem } from '@/app/services/politicasRuntimeService';
import { type PoliticaBypassPipeline } from '@/app/services/politicaBypassService';

/** Tipos, constantes y utilidades de PoliticasRuntimePanel, separados del componente y de su hook. */
export type PoliticasRuntimePanelProps = {
  className?: string;
};


export const NUEVA_POLITICA_VALUE = '__new__';

export const CATALOGO_POLITICAS = 'POLITICAS_RUNTIME';

export const CATALOGO_TIPOS = 'TIPOS';

export const CATALOGO_EFECTOS = 'EFECTOS';

export const CATALOGO_DOMINIOS = 'DOMINIOS';

export const CATALOGO_APIS_DOMINIOS = 'APIS_DOMINIOS';

export const politicaId = (politica: PoliticaRuntime | null | undefined) => String(politica?.iud || politica?._id || '').trim();


export const parseListaCsv = (value: string): string[] => (
  value.split(/[,;\s]+/).map((v) => v.trim().toUpperCase()).filter(Boolean)
);


export const normalizarIdApiOpcional = (id: unknown): string | undefined => {
  const norm = normalizePublicIdForApi(id);
  return isOpaqueDocumentId(norm) ? norm : undefined;
};


export const normalizarIdsApi = (ids: string[]): string[] => (
  [...new Set(ids.map((id) => normalizePublicIdForApi(id)).filter((id) => isOpaqueDocumentId(id)))]
);


export const resolverIdCatalogo = (
  items: Array<{ id?: string; valor: string }>,
  valor: string,
): string | undefined => {
  const normValor = valor.trim().toUpperCase();
  const item = items.find((i) => i.valor === normValor);
  return normalizarIdApiOpcional(item?.id);
};


export const sanitizarMetadata = (meta: Record<string, unknown>): Record<string, unknown> => {
  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(meta)) {
    if (value === undefined || value === null) continue;
    out[key] = value;
  }
  return out;
};


export const scopeApisDominiosIds = (politica: PoliticaRuntime | null | undefined): string[] => {
  const scope = (politica?.scope ?? {}) as { apisDominiosIds?: string[]; apisDominios?: string };
  const desdeLista = Array.isArray(scope.apisDominiosIds)
    ? scope.apisDominiosIds.map((id) => String(id).trim()).filter(Boolean)
    : [];
  if (desdeLista.length) return normalizarIdsApi(desdeLista);
  const uno = String(scope.apisDominios ?? '').trim();
  return uno ? normalizarIdsApi([uno]) : [];
};


export const referenciaDePolitica = (politica: PoliticaRuntime | null | undefined): string[] => {
  const cond = politica?.condiciones;
  const lista = cond?.referencia?.length
    ? cond.referencia
    : (cond?.bypassDominios?.length ? cond.bypassDominios : [politica?.dominio].filter(Boolean));
  return (lista as string[]).map((v) => String(v).trim().toUpperCase()).filter(Boolean);
};


export const scopeEntityId = (scope: Record<string, unknown> | null | undefined, key: string): string => {
  const raw = scope?.[key];
  if (raw == null || raw === '') return '';
  return normalizarIdApiOpcional(
    typeof raw === 'object' && raw !== null && '_id' in raw
      ? (raw as { _id?: unknown })._id
      : raw,
  ) || '';
};


export const idsFromMetadata = (meta: Record<string, unknown>, key: string): string[] => {
  const raw = meta[key];
  if (!Array.isArray(raw)) return [];
  return normalizarIdsApi(raw.map((id) => String(id)));
};


export const idsFromChecked = (map: Record<string, boolean>): string[] => (
  Object.entries(map).filter(([, checked]) => checked).map(([id]) => id)
);


export const idsCheckedExistentes = (
  map: Record<string, boolean>,
  opciones: Array<{ id: string }>,
): string[] => {
  const existentes = new Set(opciones.map((opcion) => String(opcion.id)));
  return idsFromChecked(map).filter((id) => existentes.has(String(id)));
};


export const checkedFromIds = (ids: string[]): Record<string, boolean> => (
  ids.reduce<Record<string, boolean>>((acc, id) => {
    acc[id] = true;
    return acc;
  }, {})
);


export const resolverScopeTipo = (
  usuarioIds: string[],
  tenantCorporativoIds: string[],
  tenantGlobalIds: string[],
): string => {
  if (usuarioIds.length) return 'USUARIO';
  if (tenantCorporativoIds.length) return 'TENANT_CORPORATIVO';
  if (tenantGlobalIds.length) return 'TENANT_GLOBAL';
  return 'TENANT_SUPER_ADMIN';
};


export const TIPO_ACCION = 'ACCION';

export const TIPO_BYPASS = 'BYPASS';


export type MotorEventoDraft = {
  nombre: string;
  etiqueta: string;
  pipeline: PoliticaBypassPipeline;
  esNuevo: boolean;
};


export type PipelineDraft = {
  nombre: string;
  label: string;
  referencia: string;
  descripcion: string;
  esNuevo: boolean;
};


export const esPoliticaBypassLike = (tipoValor: string, codigoValor: string): boolean => {
  const tipoNorm = tipoValor.trim().toUpperCase();
  void codigoValor;
  return tipoNorm === TIPO_BYPASS || tipoNorm.includes('BYPASS');
};

/** Misma heurística que el backend para COMPORTAMIENTO legacy sin motorSemantica persistida. */

export const inferirMotorSemanticaComportamiento = (nombre: string, etiqueta = ''): string | null => {
  const blob = `${nombre || ''} ${etiqueta || ''}`.trim().toUpperCase();
  if (!blob) return null;
  if (blob.includes('BYPASS')) return 'BYPASS';
  if (blob.includes('REQUIERE_TECHO') || (blob.includes('TECHO') && !blob.includes('BYPASS'))) return 'REQUIERE_TECHO';
  if (blob.includes('BLOQUEA') || blob.includes('DENY') || blob.includes('DENIEGA')) return 'BLOQUEA';
  if (blob.includes('PERMITE') || blob.includes('ALLOW')) return 'PERMITE';
  if (blob.includes('NEUTRO')) return 'NEUTRO';
  return null;
};


export const resolverMotorSemanticaComportamientoUi = (
  item: PoliticaRuntimeComportamientoCatalogoItem,
): string | null => {
  const directa = String(item.motorSemantica || '').trim().toUpperCase();
  if (directa) return directa;
  return inferirMotorSemanticaComportamiento(item.nombre || item.valor, item.etiqueta || item.label);
};


export type CatalogoItemDraft = {
  pagoMembresiaOpcional?: boolean;
  categoria: PoliticaRuntimeCatalogoCategoria;
  valor: string;
  label: string;
  descripcion: string;
  comportamiento?: string;
  motorSemantica?: string;
  orden?: number;
  activo?: boolean;
  esNuevo: boolean;
};


export const draftVacio = (categoria: PoliticaRuntimeCatalogoCategoria): CatalogoItemDraft => ({
  categoria,
  valor: '',
  label: '',
  descripcion: '',
  esNuevo: true,
});


export const siguienteOrdenCatalogo = (
  categoria: PoliticaRuntimeCatalogoCategoria,
  tipos: PoliticaRuntimeCatalogoItem[],
  efectos: PoliticaRuntimeCatalogoItem[],
  referencias: PoliticaRuntimeCatalogoItem[] = [],
  comportamientos: PoliticaRuntimeComportamientoCatalogoItem[] = [],
): number => {
  const lista = categoria === 'TIPO'
    ? tipos
    : categoria === 'EFECTO'
      ? efectos
      : categoria === 'REFERENCIA'
        ? referencias
        : comportamientos;
  const max = lista.reduce((acc, item) => {
    if (!('orden' in item)) return acc;
    const n = Number(item.orden);
    return Number.isFinite(n) ? Math.max(acc, n) : acc;
  }, 0);
  return max > 0 ? max + 1 : lista.length + 1;
};


export const tabDeCategoria = (
  categoria: PoliticaRuntimeCatalogoCategoria,
): 'CODIGO' | 'TIPOS' | 'EFECTOS' | 'REFERENCIA' | 'COMPORTAMIENTO' | 'SEMANTICA_MOTOR' => {
  if (categoria === 'CODIGO') return 'CODIGO';
  if (categoria === 'TIPO') return 'TIPOS';
  if (categoria === 'EFECTO') return 'EFECTOS';
  if (categoria === 'REFERENCIA') return 'REFERENCIA';
  if (categoria === 'SEMANTICA_MOTOR') return 'SEMANTICA_MOTOR';
  return 'COMPORTAMIENTO';
};


export const labelCategoriaCatalogo = (categoria: PoliticaRuntimeCatalogoCategoria): string => {
  if (categoria === 'CODIGO') return 'codigo de politica';
  if (categoria === 'TIPO') return 'tipo';
  if (categoria === 'EFECTO') return 'efecto';
  if (categoria === 'REFERENCIA') return 'referencia / dominio';
  if (categoria === 'SEMANTICA_MOTOR') return 'semántica del motor';
  return 'comportamiento';
};

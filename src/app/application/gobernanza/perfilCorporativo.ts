import { resolveApiEntityId } from '../../utils/normalizeMongoId';

export type PerfilCorporativoScopeOpcion = {
  id: string;
  perfilCorporativoId: string;
  label: string;
  razonSocial: string;
  estadoPerfilCorporativo?: string;
  publicar?: boolean;
};

/** ID público (iud/UUID) u ObjectId para llamadas API de perfil corporativo. */
export function resolvePerfilCorporativoApiId(
  item: Record<string, unknown> | null | undefined
): string {
  if (!item) return '';
  return resolveApiEntityId(item.perfilCorporativoId ?? item.id ?? item);
}

import type { PoliticaBypassAlcanceItem } from '@/app/services/politicaBypassService';

/** Filtra entradas incompletas del cat?logo sin modificar la respuesta del servicio. */
export function isPoliticaBypassAlcanceItem(
  item: PoliticaBypassAlcanceItem | null | undefined
): item is PoliticaBypassAlcanceItem {
  return Boolean(item && String(item.alcance || '').trim());
}

export function filterAlcances(
  items: (PoliticaBypassAlcanceItem | null | undefined)[] | null | undefined
): PoliticaBypassAlcanceItem[] {
  return (items ?? []).filter(isPoliticaBypassAlcanceItem);
}

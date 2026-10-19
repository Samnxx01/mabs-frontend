import { membershipBenefits } from './membershipBenefits';
import { resolveEntityPublicId, type EntityRef } from '@/app/utils/entityPublicId';

export type MembresiaPlanApi = EntityRef & {
  esRenovacion?: boolean; correoRenovacion?: string; membresiaOrigenId?: string; cotizacionRenovacion?: string;
  nombreMembresia?: string;
  beneficios?: string[];
  precioMembresia?: number | string | null;
  tipoPagos?: string;
  metodoPagoCodigo?: string | null;
  esPrecioDefault?: boolean | string | number;
  monedasId?: { monedas?: string; iud?: string; _id?: string; id?: string } | string | null;
};

export type MembresiaPlanUi = {
  esRenovacion?: boolean; correoRenovacion?: string; membresiaOrigenId?: string; cotizacionRenovacion?: string;
  id: string;
  nombreMembresia: string;
  beneficios: string[];
  precioMembresia: number;
  tipoPagos: string;
  metodoPagoCodigo: string;
  esPrecioDefault: boolean;
  moneda: string;
};

export function normalizeMembershipPriceFromApi(value: number | string | null | undefined): number | null {
  const numericValue = Number(value);
  if (!Number.isFinite(numericValue) || numericValue <= 0) return null;
  return numericValue / 100;
}

export function isTruthyDefault(value: unknown): boolean {
  return value === true || value === 'true' || value === 1 || value === '1';
}

export function normalizeMembresiaPlanFromApi(raw: MembresiaPlanApi): MembresiaPlanUi | null {
  const id = resolveEntityPublicId(raw);
  const precio = normalizeMembershipPriceFromApi(raw.precioMembresia);
  if (!id || precio == null) return null;

  const monedaRaw = raw.monedasId;
  const moneda = typeof monedaRaw === 'object' && monedaRaw?.monedas
    ? String(monedaRaw.monedas).trim()
    : 'COP';

  return {
    id,
    esRenovacion: raw.esRenovacion === true, correoRenovacion: raw.correoRenovacion, membresiaOrigenId: raw.membresiaOrigenId, cotizacionRenovacion: raw.cotizacionRenovacion,
    nombreMembresia: String(raw.nombreMembresia || 'Membresía Premium').trim(),
    precioMembresia: precio,
    beneficios: membershipBenefits(raw.beneficios),
    tipoPagos: String(raw.tipoPagos || 'Único').trim(),
    metodoPagoCodigo: String(raw.metodoPagoCodigo || '').trim(),
    esPrecioDefault: isTruthyDefault(raw.esPrecioDefault),
    moneda,
  };
}

/** Planes visibles en checkout: default primero; si no hay default, todos los activos. */
export function pickPlanesCheckout(planes: MembresiaPlanUi[]): MembresiaPlanUi[] {
  const defaults = planes.filter((plan) => plan.esPrecioDefault);
  return defaults.length ? defaults : planes;
}

export function resolveMembershipGuestSessionId(): string {
  if (typeof window === 'undefined') return '';
  return (
    sessionStorage.getItem('mabs_guest_session_id')?.trim()
    || ''
  );
}

export const DEFAULT_MEMBERSHIP_BENEFITS = [
  'Descuentos exclusivos en productos', 'Programa de referidos activo',
  'Ganancias por cada referencia', 'Acceso de por vida',
];
export const membershipBenefits = (value: unknown): string[] => Array.isArray(value)
  ? value.filter((text): text is string => typeof text === 'string').map(text => text.trim()).filter(Boolean).slice(0, 4)
  : [...DEFAULT_MEMBERSHIP_BENEFITS];

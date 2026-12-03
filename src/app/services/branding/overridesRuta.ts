/** Ajustes de branding que dependen de la ruta, sacados de BrandingProvider. Funciones puras. */
import type { BrandingConfig } from '@/app/services/brandingWidget';

const mergeDeep = <T extends Record<string, unknown>>(target: T, source: Record<string, unknown> | undefined): T => {
  if (!source) return target;
  const output: Record<string, unknown> = { ...target };

  Object.keys(source).forEach((key) => {
    const sourceValue = source[key];
    const targetValue = output[key];
    if (
      sourceValue && typeof sourceValue === 'object' && !Array.isArray(sourceValue) &&
      targetValue && typeof targetValue === 'object' && !Array.isArray(targetValue)
    ) {
      output[key] = mergeDeep(targetValue as Record<string, unknown>, sourceValue as Record<string, unknown>);
    } else if (sourceValue !== undefined) {
      output[key] = sourceValue;
    }
  });

  return output as T;
};

const matchPattern = (pattern: string, pathname: string): boolean => {
  if (!pattern) return false;
  if (pattern === '*') return true;
  if (pattern.endsWith('/*')) {
    const base = pattern.slice(0, -2);
    return pathname.startsWith(base);
  }
  return pathname === pattern;
};

/** Aplica sobre el branding los `overrides` de la primera ruta de `widgets.routes` que coincida. */
export const applyRouteOverrides = (branding: BrandingConfig, pathname: string): BrandingConfig => {
  const routes = Array.isArray(branding.widgets?.routes)
    ? (branding.widgets?.routes as Array<Record<string, unknown>>)
    : [];

  const match = routes.find((routeConfig) => {
    const pattern = String(routeConfig.route || '');
    return matchPattern(pattern, pathname);
  });

  if (!match) return branding;
  const overrides = (match.overrides || {}) as Record<string, unknown>;
  return mergeDeep(branding as Record<string, unknown>, overrides) as BrandingConfig;
};

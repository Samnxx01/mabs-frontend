/** Escritura del branding y de la paleta activa en el documento, sacada de BrandingProvider. */
import type { BrandingConfig } from '@/app/services/brandingWidget';
import { aplicarPaletaEnApp, restaurarPaletaLocal, type ColoresPaleta } from '@/app/utils/ColorUtils';
import { obtenerColoresPublico, fusionarColoresApp } from '@/app/services/coloresAppService';

/**
 * Pone las variables CSS del branding y quita las que se pusieron antes y ya no vienen.
 * `appliedVars` se actualiza con las que quedan aplicadas.
 */
export const applyBranding = (branding: BrandingConfig, appliedVars: Set<string>): void => {
  const root = document.documentElement;
  const nextVars = new Set<string>();
  const setVar = (key: string, value?: string): void => {
    if (!value) return;
    root.style.setProperty(key, value);
    nextVars.add(key);
  };

  const fontBase = branding.tipografia?.fontFamilyBase;
  const fontHeading = branding.tipografia?.fontFamilyHeading;
  setVar('--font-family-base', fontBase);
  setVar('--font-family-heading', fontHeading);

  const radius = branding.botones?.radius;
  const fontWeight = branding.botones?.fontWeight;
  setVar('--radius', radius);
  setVar('--button-radius', radius);
  setVar('--button-font-weight', fontWeight);

  Object.entries(branding.tipografia?.extras || {}).forEach(([key, value]) => setVar(`--${key}`, value));
  Object.entries(branding.botones?.extras || {}).forEach(([key, value]) => setVar(`--${key}`, value));
  Object.entries(branding.paleta?.extras || {}).forEach(([key, value]) => setVar(`--${key}`, value));
  Object.entries(branding.tokens || {}).forEach(([key, value]) => setVar(`--${key}`, value));

  appliedVars.forEach((cssVar) => {
    if (!nextVars.has(cssVar)) root.style.removeProperty(cssVar);
  });
  appliedVars.clear();
  nextVars.forEach((cssVar) => appliedVars.add(cssVar));
};

// Carga y aplica la paleta activa desde el endpoint público (sin JWT).
// Funciona para vistas públicas y privadas por igual.
export const cargarYAplicarPaletaActiva = async (): Promise<void> => {
  try {
    const res = await obtenerColoresPublico();
    aplicarPaletaEnApp(fusionarColoresApp(res?.colores) as ColoresPaleta);
  } catch {
    if (!restaurarPaletaLocal()) {
      aplicarPaletaEnApp(fusionarColoresApp() as ColoresPaleta);
    }
  }
};

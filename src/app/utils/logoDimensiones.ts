import type { CSSProperties } from 'react';

export type LogoBreakpointDims = { movil: number; escritorio: number };
export type LogoDimensiones = { publico: LogoBreakpointDims; privado: LogoBreakpointDims };
export type LogoNavbarTipo = keyof LogoDimensiones;

export const LOGO_DIMENSION_MIN = 16;
export const LOGO_DIMENSION_MAX = 160;

export const LOGO_DIMENSIONES_DEFAULT: LogoDimensiones = {
  publico: { movil: 28, escritorio: 32 },
  privado: { movil: 28, escritorio: 32 },
};

const clamp = (value: unknown, fallback: number): number => {
  const n = Math.round(Number(value));
  if (!Number.isFinite(n)) return fallback;
  return Math.min(LOGO_DIMENSION_MAX, Math.max(LOGO_DIMENSION_MIN, n));
};

export const normalizeLogoDimensiones = (raw?: Partial<Record<LogoNavbarTipo, Partial<LogoBreakpointDims>>> | null): LogoDimensiones => ({
  publico: {
    movil: clamp(raw?.publico?.movil, LOGO_DIMENSIONES_DEFAULT.publico.movil),
    escritorio: clamp(raw?.publico?.escritorio, LOGO_DIMENSIONES_DEFAULT.publico.escritorio),
  },
  privado: {
    movil: clamp(raw?.privado?.movil, LOGO_DIMENSIONES_DEFAULT.privado.movil),
    escritorio: clamp(raw?.privado?.escritorio, LOGO_DIMENSIONES_DEFAULT.privado.escritorio),
  },
});

/** Padding vertical (px) que se deja alrededor del logo dentro de la barra. */
const BAR_PADDING = 16;
const BAR_MIN = { movil: 57, escritorio: 64 };

/**
 * Variables CSS para el navbar. Se consumen con clases responsive:
 *   logo:  h-[var(--logo-h-m)] md:h-[var(--logo-h-d)]
 *   barra: h-[var(--bar-h-m)]  md:h-[var(--bar-h-d)]
 * La barra crece solo si el logo configurado no cabe en el alto mínimo.
 */
export const getNavbarLogoStyle = (
  dims: LogoBreakpointDims = LOGO_DIMENSIONES_DEFAULT.publico,
  minBar: LogoBreakpointDims = BAR_MIN
): CSSProperties =>
  ({
    '--logo-h-m': `${dims.movil}px`,
    '--logo-h-d': `${dims.escritorio}px`,
    '--bar-h-m': `${Math.max(minBar.movil, dims.movil + BAR_PADDING)}px`,
    '--bar-h-d': `${Math.max(minBar.escritorio, dims.escritorio + BAR_PADDING)}px`,
  }) as CSSProperties;

/** El header admin siempre medía 64px; se conserva como mínimo. */
export const ADMIN_BAR_MIN: LogoBreakpointDims = { movil: 64, escritorio: 64 };

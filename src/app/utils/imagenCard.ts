import type { CSSProperties } from 'react';

/**
 * completa: se adapta a la proporción de la foto, sin recorte ni bandas (el alto es el máximo).
 * cover: llena la caja y recorta. contain: no recorta pero deja bandas.
 */
export type ImagenCardAjuste = 'completa' | 'cover' | 'contain';

/**
 * Tamaño de la imagen en la tarjeta. Siempre relativo a la tarjeta para no romper el responsive:
 * alto en px por breakpoint, ancho en % del ancho de la tarjeta (nunca px).
 * Mantener sincronizado con `server-mabs/src/helpers/productos/imagenCard.js`.
 */
export interface ImagenCardConfig {
  altoMovil: number;
  altoEscritorio: number;
  anchoMovil: number;
  anchoEscritorio: number;
  ajuste: ImagenCardAjuste;
}

export type ImagenCardCampo = 'altoMovil' | 'altoEscritorio' | 'anchoMovil' | 'anchoEscritorio';

export const IMAGEN_CARD_LIMITES: Record<ImagenCardCampo, { min: number; max: number; unidad: 'px' | '%'; label: string }> = {
  altoMovil: { min: 120, max: 500, unidad: 'px', label: 'Alto en móvil' },
  altoEscritorio: { min: 120, max: 800, unidad: 'px', label: 'Alto en escritorio' },
  anchoMovil: { min: 50, max: 100, unidad: '%', label: 'Ancho en móvil' },
  anchoEscritorio: { min: 40, max: 100, unidad: '%', label: 'Ancho en escritorio' },
};

export const IMAGEN_CARD_DEFAULT: ImagenCardConfig = {
  altoMovil: 280,
  altoEscritorio: 360,
  anchoMovil: 100,
  anchoEscritorio: 100,
  // Sin configuración, los productos conservan el aspecto previo (caja fija que llena y recorta).
  // "Completa" solo aplica donde se elija explícitamente.
  ajuste: 'cover',
};

const CAMPOS = Object.keys(IMAGEN_CARD_LIMITES) as ImagenCardCampo[];

const clamp = (campo: ImagenCardCampo, value: unknown): number => {
  const { min, max } = IMAGEN_CARD_LIMITES[campo];
  const n = Math.round(Number(value));
  if (!Number.isFinite(n)) return IMAGEN_CARD_DEFAULT[campo];
  return Math.min(max, Math.max(min, n));
};

export const normalizeImagenCard = (raw?: Partial<ImagenCardConfig> | null): ImagenCardConfig => {
  const out = { ...IMAGEN_CARD_DEFAULT };
  for (const campo of CAMPOS) out[campo] = clamp(campo, raw?.[campo] ?? IMAGEN_CARD_DEFAULT[campo]);
  out.ajuste = raw?.ajuste === 'contain' || raw?.ajuste === 'cover' || raw?.ajuste === 'completa'
    ? raw.ajuste
    : IMAGEN_CARD_DEFAULT.ajuste;
  return out;
};

/** Override del producto si es válido; si no, la config global. */
export const resolveImagenCard = (
  override: Partial<ImagenCardConfig> | null | undefined,
  global: ImagenCardConfig
): ImagenCardConfig =>
  override && override.altoMovil != null && override.altoEscritorio != null
    ? normalizeImagenCard(override)
    : global;

/** Error por campo (vacío = válido). Mismas reglas que el backend. */
export const validateImagenCard = (cfg: ImagenCardConfig): Partial<Record<ImagenCardCampo, string>> => {
  const errors: Partial<Record<ImagenCardCampo, string>> = {};
  for (const campo of CAMPOS) {
    const { min, max, unidad } = IMAGEN_CARD_LIMITES[campo];
    const v = cfg[campo];
    if (!Number.isFinite(v) || v < min || v > max) errors[campo] = `Entre ${min} y ${max} ${unidad}`;
  }
  if (!errors.altoMovil && !errors.altoEscritorio && cfg.altoMovil > cfg.altoEscritorio) {
    errors.altoMovil = 'No puede superar el alto en escritorio';
  }
  return errors;
};

/**
 * Variables CSS para la tarjeta, consumidas con clases responsive:
 *   alto:  h-[var(--img-h-m)] md:h-[var(--img-h-d)]
 *   ancho: w-[var(--img-w-m)] md:w-[var(--img-w-d)]
 */
export const getImagenCardStyle = (cfg: ImagenCardConfig): CSSProperties =>
  ({
    '--img-h-m': `${cfg.altoMovil}px`,
    '--img-h-d': `${cfg.altoEscritorio}px`,
    '--img-w-m': `${cfg.anchoMovil}%`,
    '--img-w-d': `${cfg.anchoEscritorio}%`,
  }) as CSSProperties;

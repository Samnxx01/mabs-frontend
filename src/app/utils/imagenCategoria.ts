import type { CSSProperties } from 'react';

/**
 * Tamaño de la imagen de categorías padre y subcategorías en el catálogo público.
 * Ambas se dibujan SIEMPRE redondas (círculo con el nombre debajo) y se parametrizan por separado:
 * cada entidad tiene su propio valor global y su propio override por ítem, así cambiar una nunca
 * afecta a la otra. Solo varía el diámetro por breakpoint (px), con límites para no romper el
 * responsive. Mantener sincronizado con `server-mabs/src/helpers/productos/imagenCategoria.js`.
 */
export type ImagenEntidad = 'categoria' | 'subcategoria';

export interface ImagenCircularConfig {
  diametroMovil: number;
  diametroEscritorio: number;
}

export type ImagenCategoriaConfig = ImagenCircularConfig;
export type ImagenSubcategoriaConfig = ImagenCircularConfig;
export type ImagenConfig = ImagenCircularConfig;

export interface ImagenCategoriasGlobal {
  categoria: ImagenCircularConfig;
  subcategoria: ImagenCircularConfig;
}

export interface CampoLimite {
  min: number;
  max: number;
  unidad: 'px';
  label: string;
}

export const LIMITES: Record<ImagenEntidad, Record<keyof ImagenCircularConfig, CampoLimite>> = {
  categoria: {
    diametroMovil: { min: 100, max: 280, unidad: 'px', label: 'Diámetro' },
    diametroEscritorio: { min: 100, max: 360, unidad: 'px', label: 'Diámetro' },
  },
  subcategoria: {
    diametroMovil: { min: 80, max: 240, unidad: 'px', label: 'Diámetro' },
    diametroEscritorio: { min: 80, max: 320, unidad: 'px', label: 'Diámetro' },
  },
};

export const DEFAULTS: Record<ImagenEntidad, ImagenCircularConfig> = {
  categoria: { diametroMovil: 160, diametroEscritorio: 220 },
  subcategoria: { diametroMovil: 140, diametroEscritorio: 180 },
};

export const IMAGEN_CATEGORIAS_DEFAULT: ImagenCategoriasGlobal = {
  categoria: DEFAULTS.categoria,
  subcategoria: DEFAULTS.subcategoria,
};

const clamp = (limite: CampoLimite, value: unknown, fallback: number): number => {
  const n = Math.round(Number(value));
  if (!Number.isFinite(n)) return fallback;
  return Math.min(limite.max, Math.max(limite.min, n));
};

export const normalizeImagen = (
  entidad: ImagenEntidad,
  raw?: Partial<ImagenCircularConfig> | null
): ImagenCircularConfig => ({
  diametroMovil: clamp(LIMITES[entidad].diametroMovil, raw?.diametroMovil ?? DEFAULTS[entidad].diametroMovil, DEFAULTS[entidad].diametroMovil),
  diametroEscritorio: clamp(LIMITES[entidad].diametroEscritorio, raw?.diametroEscritorio ?? DEFAULTS[entidad].diametroEscritorio, DEFAULTS[entidad].diametroEscritorio),
});

export const normalizeImagenCategorias = (
  raw?: { categoria?: Partial<ImagenCircularConfig> | null; subcategoria?: Partial<ImagenCircularConfig> | null } | null
): ImagenCategoriasGlobal => ({
  categoria: normalizeImagen('categoria', raw?.categoria),
  subcategoria: normalizeImagen('subcategoria', raw?.subcategoria),
});

/** Override del ítem si es válido (los antiguos con alto/ancho se ignoran); si no, el global de su entidad. */
export const resolveImagen = (
  entidad: ImagenEntidad,
  override: Partial<ImagenCircularConfig> | null | undefined,
  global: ImagenCircularConfig
): ImagenCircularConfig =>
  override && override.diametroMovil != null && override.diametroEscritorio != null
    ? normalizeImagen(entidad, override)
    : global;

/** Error por campo (vacío = válido). Mismas reglas que el backend. */
export const validateImagen = (
  entidad: ImagenEntidad,
  cfg: ImagenCircularConfig
): Partial<Record<keyof ImagenCircularConfig, string>> => {
  const errors: Partial<Record<keyof ImagenCircularConfig, string>> = {};
  (Object.keys(LIMITES[entidad]) as (keyof ImagenCircularConfig)[]).forEach((campo) => {
    const { min, max, unidad } = LIMITES[entidad][campo];
    const v = cfg[campo];
    if (!Number.isFinite(v) || v < min || v > max) errors[campo] = `Entre ${min} y ${max} ${unidad}`;
  });
  if (!errors.diametroMovil && !errors.diametroEscritorio && cfg.diametroMovil > cfg.diametroEscritorio) {
    errors.diametroMovil = 'No puede superar el diámetro en escritorio';
  }
  return errors;
};

/** Variables CSS del círculo: h/w-[var(--circ-d-m)] md:h/w-[var(--circ-d-d)]. */
export const getCircularStyle = (cfg: ImagenCircularConfig): CSSProperties =>
  ({
    '--circ-d-m': `${cfg.diametroMovil}px`,
    '--circ-d-d': `${cfg.diametroEscritorio}px`,
  }) as CSSProperties;

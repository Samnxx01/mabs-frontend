import type { CSSProperties } from 'react';

/**
 * Tamaño de la imagen de categorías (tarjeta) y subcategorías (círculo) en el catálogo público.
 * Todo relativo para no romper el responsive: alto/diámetro en px por breakpoint y ancho en % de la
 * tarjeta, con límites por campo. Mantener sincronizado con
 * `server-mabs/src/helpers/productos/imagenCategoria.js`.
 */
export type ImagenEntidad = 'categoria' | 'subcategoria';

export type ImagenCategoriaAjuste = 'contain' | 'cover' | 'completa';

export interface ImagenCategoriaConfig {
  altoMovil: number;
  altoEscritorio: number;
  anchoMovil: number;
  anchoEscritorio: number;
  ajuste: ImagenCategoriaAjuste;
}

/** Las subcategorías son siempre redondas: solo se parametriza el diámetro. */
export interface ImagenSubcategoriaConfig {
  diametroMovil: number;
  diametroEscritorio: number;
}

export type ImagenConfig = ImagenCategoriaConfig | ImagenSubcategoriaConfig;

export interface ImagenCategoriasGlobal {
  categoria: ImagenCategoriaConfig;
  subcategoria: ImagenSubcategoriaConfig;
}

export interface CampoLimite {
  min: number;
  max: number;
  unidad: 'px' | '%';
  label: string;
}

export const LIMITES_CATEGORIA: Record<keyof Omit<ImagenCategoriaConfig, 'ajuste'>, CampoLimite> = {
  altoMovil: { min: 150, max: 500, unidad: 'px', label: 'Alto' },
  altoEscritorio: { min: 150, max: 600, unidad: 'px', label: 'Alto' },
  anchoMovil: { min: 50, max: 100, unidad: '%', label: 'Ancho' },
  anchoEscritorio: { min: 40, max: 100, unidad: '%', label: 'Ancho' },
};

export const LIMITES_SUBCATEGORIA: Record<keyof ImagenSubcategoriaConfig, CampoLimite> = {
  diametroMovil: { min: 80, max: 240, unidad: 'px', label: 'Diámetro' },
  diametroEscritorio: { min: 80, max: 320, unidad: 'px', label: 'Diámetro' },
};

// Sin configuración se conserva el aspecto previo de las categorías (caja de 300 px, imagen contenida).
export const CATEGORIA_DEFAULT: ImagenCategoriaConfig = {
  altoMovil: 300,
  altoEscritorio: 300,
  anchoMovil: 100,
  anchoEscritorio: 100,
  ajuste: 'contain',
};

export const SUBCATEGORIA_DEFAULT: ImagenSubcategoriaConfig = {
  diametroMovil: 140,
  diametroEscritorio: 180,
};

export const IMAGEN_CATEGORIAS_DEFAULT: ImagenCategoriasGlobal = {
  categoria: CATEGORIA_DEFAULT,
  subcategoria: SUBCATEGORIA_DEFAULT,
};

const clamp = (limite: CampoLimite, value: unknown, fallback: number): number => {
  const n = Math.round(Number(value));
  if (!Number.isFinite(n)) return fallback;
  return Math.min(limite.max, Math.max(limite.min, n));
};

export const normalizeCategoria = (raw?: Partial<ImagenCategoriaConfig> | null): ImagenCategoriaConfig => ({
  altoMovil: clamp(LIMITES_CATEGORIA.altoMovil, raw?.altoMovil ?? CATEGORIA_DEFAULT.altoMovil, CATEGORIA_DEFAULT.altoMovil),
  altoEscritorio: clamp(LIMITES_CATEGORIA.altoEscritorio, raw?.altoEscritorio ?? CATEGORIA_DEFAULT.altoEscritorio, CATEGORIA_DEFAULT.altoEscritorio),
  anchoMovil: clamp(LIMITES_CATEGORIA.anchoMovil, raw?.anchoMovil ?? CATEGORIA_DEFAULT.anchoMovil, CATEGORIA_DEFAULT.anchoMovil),
  anchoEscritorio: clamp(LIMITES_CATEGORIA.anchoEscritorio, raw?.anchoEscritorio ?? CATEGORIA_DEFAULT.anchoEscritorio, CATEGORIA_DEFAULT.anchoEscritorio),
  ajuste: raw?.ajuste === 'cover' || raw?.ajuste === 'completa' || raw?.ajuste === 'contain' ? raw.ajuste : CATEGORIA_DEFAULT.ajuste,
});

export const normalizeSubcategoria = (raw?: Partial<ImagenSubcategoriaConfig> | null): ImagenSubcategoriaConfig => ({
  diametroMovil: clamp(LIMITES_SUBCATEGORIA.diametroMovil, raw?.diametroMovil ?? SUBCATEGORIA_DEFAULT.diametroMovil, SUBCATEGORIA_DEFAULT.diametroMovil),
  diametroEscritorio: clamp(LIMITES_SUBCATEGORIA.diametroEscritorio, raw?.diametroEscritorio ?? SUBCATEGORIA_DEFAULT.diametroEscritorio, SUBCATEGORIA_DEFAULT.diametroEscritorio),
});

export const normalizeImagenCategorias = (
  raw?: { categoria?: Partial<ImagenCategoriaConfig> | null; subcategoria?: Partial<ImagenSubcategoriaConfig> | null } | null
): ImagenCategoriasGlobal => ({
  categoria: normalizeCategoria(raw?.categoria),
  subcategoria: normalizeSubcategoria(raw?.subcategoria),
});

/** Override del ítem si es válido; si no, la config global de su entidad. */
export const resolveCategoria = (
  override: Partial<ImagenCategoriaConfig> | null | undefined,
  global: ImagenCategoriaConfig
): ImagenCategoriaConfig =>
  override && override.altoMovil != null && override.altoEscritorio != null ? normalizeCategoria(override) : global;

export const resolveSubcategoria = (
  override: Partial<ImagenSubcategoriaConfig> | null | undefined,
  global: ImagenSubcategoriaConfig
): ImagenSubcategoriaConfig =>
  override && override.diametroMovil != null && override.diametroEscritorio != null
    ? normalizeSubcategoria(override)
    : global;

/** Error por campo (vacío = válido). Mismas reglas que el backend. */
export const validateImagen = (
  entidad: ImagenEntidad,
  cfg: ImagenConfig
): Record<string, string> => {
  const errors: Record<string, string> = {};
  const limites: Record<string, CampoLimite> = entidad === 'categoria' ? LIMITES_CATEGORIA : LIMITES_SUBCATEGORIA;
  const values = cfg as unknown as Record<string, number>;
  for (const [campo, { min, max, unidad }] of Object.entries(limites)) {
    const v = values[campo];
    if (!Number.isFinite(v) || v < min || v > max) errors[campo] = `Entre ${min} y ${max} ${unidad}`;
  }
  const [movil, escritorio] = entidad === 'categoria' ? ['altoMovil', 'altoEscritorio'] : ['diametroMovil', 'diametroEscritorio'];
  if (!errors[movil] && !errors[escritorio] && values[movil] > values[escritorio]) {
    errors[movil] = 'No puede superar el valor de escritorio';
  }
  return errors;
};

/** Variables CSS de la tarjeta de categoría: h-[var(--cat-h-m)] md:h-[var(--cat-h-d)], w-[var(--cat-w-m)] md:w-[var(--cat-w-d)]. */
export const getCategoriaStyle = (cfg: ImagenCategoriaConfig): CSSProperties =>
  ({
    '--cat-h-m': `${cfg.altoMovil}px`,
    '--cat-h-d': `${cfg.altoEscritorio}px`,
    '--cat-w-m': `${cfg.anchoMovil}%`,
    '--cat-w-d': `${cfg.anchoEscritorio}%`,
  }) as CSSProperties;

/** Variables CSS del círculo de subcategoría: h/w-[var(--sub-d-m)] md:h/w-[var(--sub-d-d)]. */
export const getSubcategoriaStyle = (cfg: ImagenSubcategoriaConfig): CSSProperties =>
  ({
    '--sub-d-m': `${cfg.diametroMovil}px`,
    '--sub-d-d': `${cfg.diametroEscritorio}px`,
  }) as CSSProperties;

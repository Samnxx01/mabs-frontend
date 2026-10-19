import { apiFetch, apiFetchPublic } from './api';
import type { ColorOpcionalKey } from '@/app/utils/coloresOpcionales';

/**
 * Los colores opcionales (botón flotante de WhatsApp e íconos del footer) NO tienen valor por defecto: vacío/ausente
 * = "sin definir" y la app usa los colores del tema. Ver `app/utils/coloresOpcionales.ts`.
 */
export interface ColoresApp extends Partial<Record<ColorOpcionalKey, string>> {
  COLOR_PRIMARY: string;
  COLOR_ACCENT: string;
  COLOR_LIGHT: string;
  COLOR_BG: string;
  COLOR_CHAMPAGNE: string;
  COLOR_SUNSET: string;
  COLOR_TEXT: string;
  FONT_FAMILY: string;
}

export const FUENTES_APP = [
  'Poppins', 'Arial', 'Verdana', 'Georgia', 'Times New Roman', 'Trebuchet MS', 'Courier New',
] as const;

/**
 * SIN colores por defecto: un color vacío significa "sin definir". Solo rige lo que el admin parametriza en la
 * paleta (el servidor tampoco tiene colores de respaldo). La fuente sí conserva un respaldo porque no es un color.
 */
export const PALETA_SIN_DEFINIR: ColoresApp = {
  COLOR_PRIMARY:   '',
  COLOR_ACCENT:    '',
  COLOR_LIGHT:     '',
  COLOR_BG:        '',
  COLOR_CHAMPAGNE: '',
  COLOR_SUNSET:    '',
  COLOR_TEXT:      '',
  FONT_FAMILY:     'Poppins',
};

/** Completa lo que falte con "sin definir" (cadena vacía); nunca inventa un color. */
export const fusionarColoresApp = (partial?: Partial<ColoresApp> | null): ColoresApp => ({
  ...PALETA_SIN_DEFINIR,
  ...(partial || {}),
});

// Sin JWT — para vistas públicas y BrandingProvider
export const obtenerColoresPublico = (): Promise<{ ok: boolean; colores: ColoresApp }> =>
  apiFetchPublic('/api/colores-app/publica');

// Con JWT — solo desde el admin
export const guardarColoresApp = (
  colores: Partial<ColoresApp>
): Promise<{ ok: boolean; msg: string; colores: ColoresApp }> =>
  apiFetch('/api/colores-app', { method: 'PUT', body: { colores } });

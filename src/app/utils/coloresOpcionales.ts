/**
 * Colores OPCIONALES de la paleta (botón flotante de WhatsApp e íconos del footer).
 *
 * No tienen valor por defecto: vacío/ausente = "sin definir" y la app usa los colores del tema (el módulo de paleta
 * los muestra como "Sin definir" y permite quitarlos). Única fuente para el editor de paleta, `aplicarPaletaEnApp`
 * y el footer. Mantener sincronizado con `server-mabs/src/helpers/colores-app/coloresOpcionales.js`.
 */
export const COLORES_OPCIONALES_KEYS = [
  'COLOR_WHATSAPP',
  'COLOR_WHATSAPP_ICONO',
  'COLOR_ICONO_FOOTER',
  'COLOR_ICONO_FACEBOOK',
  'COLOR_ICONO_INSTAGRAM',
  'COLOR_ICONO_TWITTER',
  'COLOR_ICONO_YOUTUBE',
  'COLOR_ICONO_LINKEDIN',
  'COLOR_ICONO_WHATSAPP',
  'COLOR_ICONO_CORREO',
  'COLOR_ICONO_TELEFONO',
  'COLOR_ICONO_HORARIO',
] as const;

export type ColorOpcionalKey = (typeof COLORES_OPCIONALES_KEYS)[number];

/** Subcategorías del editor de paleta (los colores base no pertenecen a ninguna). */
export type GrupoColor = 'whatsapp' | 'iconos';

export const GRUPOS_COLOR: Record<GrupoColor, { titulo: string; descripcion: string }> = {
  whatsapp: {
    titulo: 'Botón flotante de WhatsApp',
    descripcion: 'Fondo e ícono del botón flotante de las vistas públicas. Sin color por defecto: sin definir usa el color de botón del tema.',
  },
  iconos: {
    titulo: 'Colores de íconos del footer',
    descripcion: 'Parametriza cada ícono del footer (redes sociales y datos de contacto). Sin color por defecto: sin definir usa el color de texto del tema.',
  },
};

export interface ColorOpcionalMeta {
  key: ColorOpcionalKey;
  label: string;
  cssVar: string;
  afecta: string;
  elementos: string[];
  noAfecta: string;
  grupo: GrupoColor;
  opcional: true;
}

const NO_AFECTA_ICONO = 'No cambia otros íconos de la app ni el color de los textos.';

const icono = (key: ColorOpcionalKey, cssVar: string, label: string, elemento: string): ColorOpcionalMeta => ({
  key,
  label,
  cssVar,
  afecta: `Color del ${elemento} del footer. Sin color por defecto.`,
  elementos: [`${elemento[0].toUpperCase()}${elemento.slice(1)} del footer`, 'Si lo dejas sin definir, usa el color general de íconos del footer (o el del tema)'],
  noAfecta: NO_AFECTA_ICONO,
  grupo: 'iconos',
  opcional: true,
});

export const COLORES_OPCIONALES_META: ColorOpcionalMeta[] = [
  {
    key: 'COLOR_WHATSAPP',
    label: 'WhatsApp: fondo del botón flotante',
    cssVar: '--whatsapp',
    afecta: 'Color de fondo del botón flotante de WhatsApp de las vistas públicas. Sin color por defecto.',
    elementos: [
      'Fondo del botón flotante de WhatsApp (abajo a la derecha)',
      'Si lo dejas sin definir, el botón usa el color de botón del tema',
    ],
    noAfecta: 'No cambia los demás botones de la app ni los íconos del footer. El botón solo aparece si hay un enlace de WhatsApp en Redes sociales.',
    grupo: 'whatsapp',
    opcional: true,
  },
  {
    key: 'COLOR_WHATSAPP_ICONO',
    label: 'WhatsApp: color del ícono flotante',
    cssVar: '--whatsapp-icono',
    afecta: 'Color del ícono dentro del botón flotante de WhatsApp. Sin color por defecto.',
    elementos: [
      'Ícono del botón flotante de WhatsApp',
      'Si lo dejas sin definir, se elige un color legible sobre el fondo (o el texto de botón del tema)',
    ],
    noAfecta: 'No cambia el fondo del botón ni los íconos del footer.',
    grupo: 'whatsapp',
    opcional: true,
  },
  {
    key: 'COLOR_ICONO_FOOTER',
    label: 'Footer: todos los íconos',
    cssVar: '--icono-footer',
    afecta: 'Color general de todos los íconos del footer (redes sociales y contacto). Sin color por defecto.',
    elementos: [
      'Íconos de redes sociales y de contacto que no tengan su propio color',
      'Cada ícono puede sobrescribirlo con su color individual',
    ],
    noAfecta: 'No cambia el botón flotante de WhatsApp ni los textos del footer.',
    grupo: 'iconos',
    opcional: true,
  },
  icono('COLOR_ICONO_FACEBOOK', '--icono-facebook', 'Footer: Facebook', 'ícono de Facebook'),
  icono('COLOR_ICONO_INSTAGRAM', '--icono-instagram', 'Footer: Instagram', 'ícono de Instagram'),
  icono('COLOR_ICONO_TWITTER', '--icono-twitter', 'Footer: X (Twitter)', 'ícono de X (Twitter)'),
  icono('COLOR_ICONO_YOUTUBE', '--icono-youtube', 'Footer: YouTube', 'ícono de YouTube'),
  icono('COLOR_ICONO_LINKEDIN', '--icono-linkedin', 'Footer: LinkedIn', 'ícono de LinkedIn'),
  icono('COLOR_ICONO_WHATSAPP', '--icono-whatsapp', 'Footer: WhatsApp', 'ícono de WhatsApp'),
  icono('COLOR_ICONO_CORREO', '--icono-correo', 'Footer: correo', 'ícono de correo'),
  icono('COLOR_ICONO_TELEFONO', '--icono-telefono', 'Footer: teléfono', 'ícono de teléfono'),
  icono('COLOR_ICONO_HORARIO', '--icono-horario', 'Footer: horario', 'ícono de horario'),
];

/** Variable CSS de cada color opcional (para aplicarla en :root y quitarla al restablecer la paleta). */
export const VARIABLE_CSS_OPCIONAL: Record<ColorOpcionalKey, string> = Object.fromEntries(
  COLORES_OPCIONALES_META.map((meta) => [meta.key, meta.cssVar]),
) as Record<ColorOpcionalKey, string>;

/** Color de un ícono del footer: el suyo, luego el general del footer y por último el del tema (`respaldo`). */
export const colorIconoFooter = (cssVarPropia: string, respaldoTema: string): string =>
  `hsl(var(${cssVarPropia}, var(--icono-footer, var(${respaldoTema}))))`;

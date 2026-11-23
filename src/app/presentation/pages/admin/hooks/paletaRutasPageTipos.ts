import { COLORES_OPCIONALES_META, type GrupoColor } from '@/app/utils/coloresOpcionales';
import { type ColoresApp } from '@/app/services/coloresAppService';

/** Tipos, constantes y utilidades de PaletaRutasPage, separados del componente y de su hook. */
export type PaletaColores = ColoresApp;

// ─── Metadatos de cada color ──────────────────────────────────────────────────


export const COLOR_META: Array<{
    key: keyof PaletaColores;
    label: string;
    cssVar: string;
    afecta: string;
    elementos: string[];
    noAfecta: string;
    /** Sin valor por defecto: vacío = "sin definir" (la app usa los colores del tema). */
    opcional?: boolean;
    /** Subcategoría del editor (los colores base no tienen). */
    grupo?: GrupoColor;
}> = [
    {
        key: 'COLOR_PRIMARY',
        label: 'Color principal',
        cssVar: '--primary',
        afecta: 'Define el tono dominante de toda la marca.',
        elementos: [
            'Íconos activos del menú lateral',
            'Texto de títulos y enlaces de marca',
            'Anillo de foco al hacer clic en inputs',
            'Color de encabezado del navbar',
            'Texto sobre botones (contraste)',
        ],
        noAfecta: 'No cambia el fondo general, las tarjetas ni el color base de los botones.',
    },
    {
        key: 'COLOR_ACCENT',
        label: 'Color de acento',
        cssVar: '--accent',
        afecta: 'Complementa al principal en elementos interactivos secundarios.',
        elementos: [
            'Fondo de badges y etiquetas de estado',
            'Hover de ítems del menú lateral',
            'Fondo de chips y selects al pasar el cursor',
            'Foreground del color principal (contraste)',
        ],
        noAfecta: 'No reemplaza el texto general ni el color de los botones principales.',
    },
    {
        key: 'COLOR_LIGHT',
        label: 'Color claro (muted)',
        cssVar: '--muted',
        afecta: 'Controla todos los elementos sutiles y de soporte.',
        elementos: [
            'Bordes de tarjetas, inputs y separadores',
            'Fondo de secciones atenuadas (muted)',
            'Color de placeholders y texto secundario',
            'Fondo de filas de tabla al hacer hover',
        ],
        noAfecta: 'No cambia el fondo principal, las tarjetas ni los textos de contenido.',
    },
    {
        key: 'COLOR_BG',
        label: 'Fondo general',
        cssVar: '--background',
        afecta: 'El fondo base de TODA la aplicación, público y admin.',
        elementos: [
            'Fondo de las vistas públicas (home, productos, landing)',
            'Fondo del panel admin',
            'Fondo del layout principal que envuelve todo',
        ],
        noAfecta: 'No cambia el interior de tarjetas, modales, botones ni el color del texto.',
    },
    {
        key: 'COLOR_CHAMPAGNE',
        label: 'Color champagne (tarjetas)',
        cssVar: '--card',
        afecta: 'Superficie de todos los contenedores flotantes.',
        elementos: [
            'Fondo de las Cards y paneles',
            'Fondo de modales y Dialogs',
            'Fondo de Popovers y Dropdowns',
            'Header y footer de emails de la plataforma',
        ],
        noAfecta: 'No cambia el fondo general de la pagina ni el color de los botones.',
    },
    {
        key: 'COLOR_SUNSET',
        label: 'Color sunset (botones)',
        cssVar: '--button',
        afecta: 'Color estándar de TODOS los botones de acción de la aplicación.',
        elementos: [
            'Botones primarios ("Ingresar", "Guardar", "Configurar")',
            'Botones de formularios, modales y confirmaciones (SweetAlert)',
            'CTAs del home, footer y landing',
            'Bordes internos de bloques y separadores cálidos',
            'Fondo de badges de estado "secondary"',
        ],
        noAfecta: 'No cambia enlaces secundarios, fondos de pagina, tarjetas ni texto general.',
    },
    {
        key: 'COLOR_TEXT',
        label: 'Color de texto',
        cssVar: '--foreground',
        afecta: 'Color de todas las letras de la aplicación, público y admin.',
        elementos: [
            'Texto del body y párrafos en toda la app',
            'Texto dentro de tarjetas, modales y popovers',
            'Texto de títulos h1–h6 en vistas públicas y admin',
            'Labels de formularios e inputs',
            'Texto en componentes shadcn/ui (Dialog, Sheet, etc.)',
        ],
        noAfecta: 'No cambia fondos, bordes ni textos de botones que tengan contraste propio.',
    },
    // Colores opcionales (WhatsApp flotante e íconos del footer): sin valor por defecto, agrupados en subcategorías.
    ...COLORES_OPCIONALES_META,
];

// ─── Componente principal ─────────────────────────────────────────────────────

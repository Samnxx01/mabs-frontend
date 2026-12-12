/**
 * Utilidad que convierte colores HEX → HSL en el formato que usa Tailwind + shadcn/ui.
 * Tailwind espera: "328 78% 54%" (sin "hsl(" ni ")")
 */
import { COLORES_OPCIONALES_KEYS, VARIABLE_CSS_OPCIONAL, type ColorOpcionalKey } from '@/app/utils/coloresOpcionales';

/** true si el valor es un HEX completo (#RGB o #RRGGBB); los colores opcionales sin definir no lo son. */
export function esColorHex(valor?: string | null): boolean {
    return /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i.test(String(valor || '').trim());
}

/**
 * Convierte un color HEX (#RRGGBB) a los valores H S% L%
 * en el formato de string que usan las CSS variables de Tailwind.
 * Ejemplo: hexToHsl("#C43670") → "328 78% 54%"
 */
export function hexToHsl(hex: string): string {
    // Normalizar — admite #RGB y #RRGGBB
    const clean = hex.replace('#', '');
    const full = clean.length === 3
        ? clean.split('').map(c => c + c).join('')
        : clean;

    const r = parseInt(full.slice(0, 2), 16) / 255;
    const g = parseInt(full.slice(2, 4), 16) / 255;
    const b = parseInt(full.slice(4, 6), 16) / 255;

    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    const delta = max - min;

    let h = 0;
    let s = 0;
    const l = (max + min) / 2;

    if (delta !== 0) {
        s = delta / (1 - Math.abs(2 * l - 1));

        switch (max) {
            case r: h = ((g - b) / delta + (g < b ? 6 : 0)) / 6; break;
            case g: h = ((b - r) / delta + 2) / 6; break;
            case b: h = ((r - g) / delta + 4) / 6; break;
        }
    }

    const hDeg = Math.round(h * 360);
    const sPct = Math.round(s * 100);
    const lPct = Math.round(l * 100);

    return `${hDeg} ${sPct}% ${lPct}%`;
}

/** Luminancia relativa WCAG de un HEX (#RGB o #RRGGBB). */
function luminancia(hex: string): number {
    const clean = String(hex || '').replace('#', '').trim();
    const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
    const canal = (desde: number): number => {
        const v = parseInt(full.slice(desde, desde + 2), 16) / 255;
        return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
    };
    return 0.2126 * canal(0) + 0.7152 * canal(2) + 0.0722 * canal(4);
}

/** Relación de contraste WCAG entre dos HEX (1 a 21). */
export function contrasteEntre(a: string, b: string): number {
    const la = luminancia(a);
    const lb = luminancia(b);
    return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

const CONTRASTE_MINIMO = 4.5; // WCAG AA para texto normal

/**
 * Elige el color de texto legible sobre uno o varios fondos. Respeta primero el orden de `candidatos`
 * (el texto parametrizado y los colores claros de la paleta); solo si ninguno llega a AA sobre todos los
 * fondos toma el de mayor contraste mínimo, incluyendo negro y blanco como último recurso.
 */
export function textoLegibleSobre(fondos: string[], candidatos: string[]): string {
    const lista = [...candidatos, '#000000', '#ffffff'];
    const peorContraste = (texto: string): number => Math.min(...fondos.map((fondo) => contrasteEntre(texto, fondo)));
    const aceptable = lista.find((texto) => peorContraste(texto) >= CONTRASTE_MINIMO);
    if (aceptable) return aceptable;
    return lista.reduce((mejor, texto) => (peorContraste(texto) > peorContraste(mejor) ? texto : mejor), lista[0]);
}

/**
 * Mapeo de colores del email (PaletaColores) → variables CSS de la app.
 * Cada entrada: [variableCSS, valorHSL]
 * Se pueden mapear múltiples variables CSS al mismo color de la paleta.
 */
export type PaletaColorKey =
    | 'COLOR_PRIMARY'
    | 'COLOR_ACCENT'
    | 'COLOR_LIGHT'
    | 'COLOR_BG'
    | 'COLOR_CHAMPAGNE'
    | 'COLOR_SUNSET'
    | 'COLOR_TEXT';

/** Los colores opcionales (WhatsApp flotante, íconos del footer) no tienen valor por defecto: vacío/ausente = tema. */
export interface ColoresPaleta extends Partial<Record<ColorOpcionalKey, string>> {
    COLOR_PRIMARY: string;
    COLOR_ACCENT: string;
    COLOR_LIGHT: string;
    COLOR_BG: string;
    COLOR_CHAMPAGNE: string;
    COLOR_SUNSET: string;
    COLOR_TEXT: string;
    FONT_FAMILY: string;
}

const FONT_STACKS: Record<string, string> = {
    Poppins: '"Poppins", system-ui, sans-serif',
    Arial: 'Arial, Helvetica, sans-serif',
    Verdana: 'Verdana, Geneva, sans-serif',
    Georgia: 'Georgia, "Times New Roman", serif',
    'Times New Roman': '"Times New Roman", Times, serif',
    'Trebuchet MS': '"Trebuchet MS", Arial, sans-serif',
    'Courier New': '"Courier New", Courier, monospace',
};

/**
 * Aplica los colores de una paleta como CSS variables en :root.
 * Convierte HEX → HSL y hace setProperty en document.documentElement.
 */
export function aplicarPaletaEnApp(colores: Omit<ColoresPaleta, 'FONT_FAMILY'> & Partial<Pick<ColoresPaleta, 'FONT_FAMILY'>>): void {
    const root = document.documentElement;

    // SIN colores por defecto: un color solo se publica si está parametrizado (HEX válido). Si falta, se elimina su
    // variable y rige el valor técnico del index.css; nada se inventa aquí.
    const hslDe = (hex?: string): string | null => (esColorHex(hex) ? hexToHsl(hex as string) : null);
    const fijar = (variable: string, valor: string | null): void => {
        if (valor) root.style.setProperty(variable, valor);
        else root.style.removeProperty(variable);
    };
    const hsl = (key: PaletaColorKey): string | null => hslDe(colores[key]);
    // Texto legible sobre cada superficie: COLOR_TEXT si contrasta (AA); si no, uno claro de la paleta o,
    // en último caso, el de mayor contraste. Así una paleta con fondos saturados no deja texto ilegible.
    // Sin ninguna superficie definida usa COLOR_TEXT tal cual (o nada si tampoco está definido).
    const candidatos = [colores.COLOR_TEXT, colores.COLOR_BG, colores.COLOR_CHAMPAGNE].filter(esColorHex) as string[];
    const textoSobre = (...fondos: Array<string | undefined>): string | null => {
        const validos = fondos.filter(esColorHex) as string[];
        return validos.length ? hexToHsl(textoLegibleSobre(validos, candidatos)) : hslDe(colores.COLOR_TEXT);
    };
    const sobrePrimary = textoSobre(colores.COLOR_PRIMARY);
    const sobreAccent = textoSobre(colores.COLOR_ACCENT);
    const sobreSunset = textoSobre(colores.COLOR_SUNSET);
    const sobreLight = textoSobre(colores.COLOR_LIGHT);
    const textoGeneral = textoSobre(colores.COLOR_BG, colores.COLOR_CHAMPAGNE);
    const textoCard = textoSobre(colores.COLOR_CHAMPAGNE);
    // muted-foreground se usa como texto secundario sobre fondo, tarjeta y superficies muted a la vez.
    const textoMuted = textoSobre(colores.COLOR_LIGHT, colores.COLOR_BG, colores.COLOR_CHAMPAGNE);
    // La fuente no es un color. Si la paleta no trae FONT_FAMILY (p. ej. las paletas de correo) se deja la fuente
    // vigente intacta; solo cuando viene informada se aplica, con Poppins como respaldo si no se reconoce.
    if (colores.FONT_FAMILY) {
        const fuenteGlobal = FONT_STACKS[colores.FONT_FAMILY] || FONT_STACKS.Poppins;
        root.style.setProperty('--font-family-base', fuenteGlobal);
        root.style.setProperty('--font-family-heading', fuenteGlobal);
    }

    fijar('--background', hsl('COLOR_BG'));

    // COLOR_TEXT → color de texto principal en toda la app
    fijar('--foreground', textoGeneral);
    fijar('--card-foreground', textoCard);
    fijar('--popover-foreground', textoCard);

    // COLOR_PRIMARY → color dominante de la app
    fijar('--primary', hsl('COLOR_PRIMARY'));
    fijar('--ring', hsl('COLOR_PRIMARY'));
    fijar('--primary-foreground', sobrePrimary);

    // COLOR_ACCENT → acento y secondary
    fijar('--accent', hsl('COLOR_ACCENT'));
    fijar('--accent-foreground', sobreAccent);

    // COLOR_SUNSET → botones de acción y tono secundario complementario
    const sunsetHsl = hsl('COLOR_SUNSET');
    fijar('--button', sunsetHsl);
    fijar('--button-foreground', sobreSunset);
    fijar('--secondary', sunsetHsl);
    fijar('--secondary-foreground', sobreSunset);

    // COLOR_LIGHT → muted, border, input
    fijar('--muted', hsl('COLOR_LIGHT'));
    fijar('--muted-foreground', textoMuted);
    fijar('--border', hsl('COLOR_LIGHT'));
    fijar('--input', hsl('COLOR_LIGHT'));

    // COLOR_CHAMPAGNE → card y popover (foreground ya fue seteado con COLOR_TEXT arriba)
    fijar('--card', hsl('COLOR_CHAMPAGNE'));
    fijar('--popover', hsl('COLOR_CHAMPAGNE'));

    // COLOR_PRIMARY también como destructive (tono de marca)
    fijar('--destructive', hsl('COLOR_PRIMARY'));
    fijar('--destructive-foreground', sobrePrimary);

    // Estados semánticos — mapeados a la paleta para que nada quede quemado:
    // success→ACCENT, warning→SUNSET, info→LIGHT; texto de estado con COLOR_TEXT.
    fijar('--success', hsl('COLOR_ACCENT'));
    fijar('--success-foreground', sobreAccent);
    fijar('--warning', hsl('COLOR_SUNSET'));
    fijar('--warning-foreground', sobreSunset);
    fijar('--info', hsl('COLOR_LIGHT'));
    fijar('--info-foreground', sobreLight);

    // Colores OPCIONALES (botón flotante de WhatsApp e íconos del footer): SIN color por defecto. Con valor definido
    // se publica su variable CSS; sin valor se elimina y la app cae a los colores del tema.
    for (const key of COLORES_OPCIONALES_KEYS) {
        const hex = colores[key];
        if (esColorHex(hex)) root.style.setProperty(VARIABLE_CSS_OPCIONAL[key], hexToHsl(hex as string));
        else root.style.removeProperty(VARIABLE_CSS_OPCIONAL[key]);
    }
    // Si solo hay fondo de WhatsApp, el ícono se elige legible sobre ese fondo (se deriva del fondo, no es un color por defecto).
    if (esColorHex(colores.COLOR_WHATSAPP)) {
        root.style.setProperty(
            '--whatsapp-foreground',
            hexToHsl(textoLegibleSobre([colores.COLOR_WHATSAPP as string], [colores.COLOR_TEXT, colores.COLOR_BG, colores.COLOR_CHAMPAGNE])),
        );
    } else {
        root.style.removeProperty('--whatsapp-foreground');
    }

    // Persistir en localStorage para restaurar al recargar
    localStorage.setItem('mabs_paleta_activa', JSON.stringify(colores));
}

/**
 * Restaura la paleta guardada en localStorage (si existe).
 * Se llama al iniciar la app para evitar el flash del color por defecto.
 */
export function restaurarPaletaLocal(): boolean {
    try {
        const raw = localStorage.getItem('mabs_paleta_activa');
        if (!raw) return false;
        const colores = JSON.parse(raw) as ColoresPaleta;
        aplicarPaletaEnApp(colores);
        return true;
    } catch {
        return false;
    }
}

/**
 * Limpia la paleta personalizada y vuelve a los colores por defecto del CSS.
 */
export function limpiarPaletaApp(): void {
    const root = document.documentElement;
    const vars = [
        '--font-family-base', '--font-family-heading',
        '--background',
        '--foreground', '--card-foreground', '--popover-foreground',
        '--primary', '--primary-foreground', '--ring',
        '--accent', '--accent-foreground',
        '--button', '--button-foreground',
        '--secondary', '--secondary-foreground',
        '--muted', '--muted-foreground',
        '--border', '--input',
        '--card',
        '--popover',
        '--destructive', '--destructive-foreground',
        '--success', '--success-foreground',
        '--warning', '--warning-foreground',
        '--info', '--info-foreground',
        '--whatsapp-foreground',
        ...Object.values(VARIABLE_CSS_OPCIONAL),
    ];
    vars.forEach(v => root.style.removeProperty(v));
    localStorage.removeItem('mabs_paleta_activa');
}

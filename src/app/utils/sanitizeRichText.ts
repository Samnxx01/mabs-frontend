/**
 * Saneamiento de HTML enriquecido antes de renderizarlo con dangerouslySetInnerHTML.
 * El backend ya sanea al guardar; esto es la segunda barrera en el cliente. Usa DOMPurify (parser real del
 * navegador, mantenido y probado contra bypasses) con la misma whitelist de formato de texto de siempre.
 */
import DOMPurify from 'dompurify';

const TAGS_PERMITIDAS = ['b', 'strong', 'i', 'em', 'u', 'span', 'p', 'br', 'div', 'font'];
const ATRIBUTOS_PERMITIDOS = ['style', 'color', 'face', 'size'];
// La barra invertida se rechaza porque CSS la usa para escapar (`u\72l(` es `url(`); el editor nunca la genera.
const DECLARACION_PELIGROSA = /(\\|expression|(url|image-set|image|cross-fade|src)\s*\(|javascript:|@import|behaviou?r)/i;

// El atributo style se conserva (el editor lo usa para color/tamaño) pero sin declaraciones capaces de ejecutar o cargar.
let hookRegistrado = false;
const registrarHookStyle = (): void => {
  if (hookRegistrado) return;
  hookRegistrado = true;
  DOMPurify.addHook('afterSanitizeAttributes', (nodo) => {
    if (!(nodo instanceof Element) || !nodo.hasAttribute('style')) return;
    const limpio = String(nodo.getAttribute('style') || '')
      .split(';')
      .map((declaracion) => declaracion.trim())
      .filter((declaracion) => declaracion && !DECLARACION_PELIGROSA.test(declaracion))
      .join('; ');
    if (limpio) nodo.setAttribute('style', limpio);
    else nodo.removeAttribute('style');
  });
};

/** Devuelve el HTML limitado a la whitelist de formato de texto. */
export const sanitizeRichText = (html?: string | null): string => {
  const entrada = String(html || '');
  if (!entrada) return '';
  registrarHookStyle();
  return DOMPurify.sanitize(entrada, {
    ALLOWED_TAGS: TAGS_PERMITIDAS,
    ALLOWED_ATTR: ATRIBUTOS_PERMITIDOS,
    ALLOW_DATA_ATTR: false,
    ALLOW_ARIA_ATTR: false,
  });
};

/**
 * Vuelca en un editor `contentEditable` un HTML que viene de fuera (datos guardados), siempre saneado:
 * asignarlo crudo a `innerHTML` ejecutaría sus manejadores (`onerror`, `onload`) en la sesión de quien edita.
 *
 * Si el editor ya contiene exactamente ese HTML (lo escribió el propio usuario y volvió por `onChange`) no se
 * toca: reinyectarlo destruiría los nodos y con ellos la selección guardada para aplicar formato.
 */
export const volcarHtmlEnEditor = (editor: HTMLElement, html?: string | null): void => {
  const valor = String(html || '');
  if (editor.innerHTML === valor) return;
  editor.innerHTML = sanitizeRichText(valor);
};

/** Texto plano equivalente, útil para validaciones y textos accesibles. */
export const richTextToPlain = (html?: string | null): string => String(html || '')
  .replace(/<[^>]*>/g, ' ')
  .replace(/&nbsp;/gi, ' ')
  .replace(/\s+/g, ' ')
  .trim();

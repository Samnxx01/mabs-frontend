/**
 * Saneamiento de HTML enriquecido antes de renderizarlo con dangerouslySetInnerHTML.
 * El backend ya sanea al guardar; esto es la segunda barrera en el cliente. Usa DOMPurify (parser real del
 * navegador, mantenido y probado contra bypasses) con la misma whitelist de formato de texto de siempre.
 */
import DOMPurify from 'dompurify';

const TAGS_PERMITIDAS = ['b', 'strong', 'i', 'em', 'u', 'span', 'p', 'br', 'div', 'font'];
const ATRIBUTOS_PERMITIDOS = ['style', 'color', 'face', 'size'];
const DECLARACION_PELIGROSA = /(expression|url\s*\(|javascript:|@import|behaviou?r)/i;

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

/** Texto plano equivalente, útil para validaciones y textos accesibles. */
export const richTextToPlain = (html?: string | null): string => String(html || '')
  .replace(/<[^>]*>/g, ' ')
  .replace(/&nbsp;/gi, ' ')
  .replace(/\s+/g, ' ')
  .trim();

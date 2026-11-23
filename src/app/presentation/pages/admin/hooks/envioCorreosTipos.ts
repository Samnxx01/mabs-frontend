import { DEFAULT_COLORS, PaletaColores, TipoCorreo } from '@/app/services/emailPaletaService';

/** Tipos, constantes y utilidades de EnvioCorreos, separados del componente y de su hook. */
export const COLOR_META: Record<keyof PaletaColores, { label: string; zones: string[] }> = {
  COLOR_SURFACE: { label: 'Fondo de tarjeta', zones: ['Tarjeta', 'Contenido central'] },
  COLOR_TEXT: { label: 'Texto principal', zones: ['Cuerpo', 'Texto de pasos'] },
  COLOR_MUTED: { label: 'Texto secundario', zones: ['Subtítulo', 'Notas', 'Pie del correo'] },
  COLOR_ON_PRIMARY: { label: 'Texto sobre botones', zones: ['Texto CTA', 'Números de pasos'] },
  COLOR_PRIMARY: { label: 'Color principal', zones: ['Botón CTA', 'Título', 'Logo', 'Texto de marca', 'Links'] },
  COLOR_ACCENT: { label: 'Color acento', zones: ['Borde del card', 'Borde ícono', 'Números de paso'] },
  COLOR_LIGHT: { label: 'Fondo ícono', zones: ['Círculo del ícono principal'] },
  COLOR_BG: { label: 'Fondo exterior', zones: ['Fondo del correo', 'Divisores'] },
  COLOR_CHAMPAGNE: { label: 'Fondo bloques', zones: ['Header', 'Footer', 'Bloque contraseña', 'Pasos'] },
  COLOR_SUNSET: { label: 'Acento cálido', zones: ['Franja superior', 'Borde bloque contraseña'] },
};

// Clases CSS del email → variable de color

export const CLASS_ZONES: [string, keyof PaletaColores][] = [
  ['body-text', 'COLOR_TEXT'],
  ['step-text', 'COLOR_TEXT'],
  ['hero-sub', 'COLOR_MUTED'],
  ['note', 'COLOR_MUTED'],
  ['container', 'COLOR_SURFACE'],
  ['logo-empresa', 'COLOR_LIGHT'],
  ['logo-mark', 'COLOR_PRIMARY'],
  ['brand', 'COLOR_PRIMARY'],
  ['header-accent', 'COLOR_PRIMARY'],
  ['header', 'COLOR_CHAMPAGNE'],
  ['badge-check', 'COLOR_LIGHT'],
  ['icon-wrap', 'COLOR_LIGHT'],
  ['hero-title', 'COLOR_PRIMARY'],
  ['title', 'COLOR_PRIMARY'],
  ['subtitle', 'COLOR_PRIMARY'],
  ['password-block', 'COLOR_CHAMPAGNE'],
  ['steps', 'COLOR_CHAMPAGNE'],
  ['btn', 'COLOR_PRIMARY'],
  ['step-num', 'COLOR_ACCENT'],
  ['footer', 'COLOR_CHAMPAGNE'],
  ['wrapper', 'COLOR_BG'],
  ['link-fallback', 'COLOR_CHAMPAGNE'],
  ['alert', 'COLOR_CHAMPAGNE'],
  ['empresa-line', 'COLOR_PRIMARY'],
  ['verify-intro', 'COLOR_PRIMARY'],
];

// Inyecta data-color-zone + script de interactividad en el HTML

export function injectInteractivity(html: string): string {
  try {
    const parser = new DOMParser();
    const doc = parser.parseFromString(html, 'text/html');

    for (const [cls, key] of CLASS_ZONES) {
      doc.querySelectorAll(`.${cls}`).forEach(el => {
        el.setAttribute('data-color-zone', key);
      });
    }

    const script = doc.createElement('script');
    script.textContent = `
      var tip = document.createElement('div');
      tip.style.cssText = 'position:fixed;top:8px;right:8px;background:#1a1a1a;color:#fff;padding:3px 12px;border-radius:20px;font-size:11px;font-family:monospace;pointer-events:none;opacity:0;transition:opacity 0.2s;z-index:9999;white-space:nowrap';
      document.body.appendChild(tip);

      var lastEl = null;
      document.addEventListener('mouseover', function(e) {
        var el = e.target.closest('[data-color-zone]');
        if (lastEl && lastEl !== el) {
          lastEl.style.outline = '';
          lastEl.style.outlineOffset = '';
          lastEl.style.cursor = '';
        }
        if (el) {
          lastEl = el;
          el.style.outline = '2px dashed #C43670';
          el.style.outlineOffset = '2px';
          el.style.cursor = 'pointer';
          tip.textContent = '✏️ Editar ' + el.dataset.colorZone;
          tip.style.opacity = '1';
        } else {
          tip.style.opacity = '0';
        }
      });

      document.addEventListener('mouseleave', function() {
        if (lastEl) { lastEl.style.outline = ''; lastEl = null; }
        tip.style.opacity = '0';
      });

      document.addEventListener('click', function(e) {
        var el = e.target.closest('[data-color-zone]');
        if (el) {
          e.preventDefault();
          e.stopPropagation();
          window.parent.postMessage({ type: 'MABS_COLOR_ZONE', key: el.dataset.colorZone }, '*');
        }
      });
    `;
    doc.body.appendChild(script);

    return '<!DOCTYPE html>' + doc.documentElement.outerHTML;
  } catch {
    return html;
  }
}


export function isValidHex(v: string) { return /^#[0-9A-Fa-f]{6}$/.test(v); }


export const EMPTY_FORM = { nombre: '', colores: { ...DEFAULT_COLORS }, tiposAsignados: [] as TipoCorreo[] };

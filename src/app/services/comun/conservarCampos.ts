/**
 * Conserva lo que el usuario escribió cuando la página se recarga (nueva versión, «Recargar ahora», F5, cambio de
 * herencia). Vale para cualquier pantalla: no conoce los formularios, solo sus campos.
 *
 * Antes de descargar la página guarda, en `sessionStorage` (solo esa pestaña), los campos que el usuario EDITÓ; al
 * volver de una recarga en la misma ruta los escribe de nuevo cuando la pantalla terminó de pintarse y de cargar sus datos.
 *
 * Nunca se guardan: contraseñas, archivos, campos ocultos, datos de tarjeta, claves/PIN/tokens ni formularios que
 * contengan una contraseña (login, registro). Tampoco las filas que la pantalla agrega con botones: solo se rellenan
 * los campos que ya existan al volver. El cierre de sesión limpia `sessionStorage`, así que el borrador no sobrevive.
 * EN: Keeps what the user typed across a page reload (best effort, sensitive fields excluded).
 */

/** Clave en `sessionStorage` del borrador pendiente de restaurar. */
export const CLAVE_BORRADOR_CAMPOS = 'mabs:campos-antes-de-recargar';
/** Una recarga más tardía que esto ya no restaura nada. */
export const VIGENCIA_BORRADOR_MS = 10 * 60_000;
/** Silencio del DOM (sin cambios) que se espera antes de escribir: deja que la pantalla cargue sus datos. */
export const ESPERA_QUIETA_MS = 400;
/** Tiempo máximo, desde que arranca la página, para encontrar los campos pendientes. */
export const PLAZO_RESTAURAR_MS = 20_000;
const MAX_VALOR = 200_000;
const MAX_CAMPOS = 300;

const TIPOS_EXCLUIDOS = new Set(['password', 'file', 'hidden', 'submit', 'button', 'reset', 'image']);
const SENSIBLE = /tarjeta|card|cvv|cvc|clave|contrase|password|passwd|\bpin\b|token|secret|otp/i;
const AUTOCOMPLETE_SENSIBLE = /^(cc-|one-time-code|current-password|new-password)/i;

/** Campo guardado: su identificación estable y su valor. */
export interface CampoGuardado { clave: string; valor: string; marcado?: boolean }
/** Borrador completo de una pantalla. */
export interface BorradorCampos { ruta: string; guardadoEn: number; campos: CampoGuardado[] }

/** Datos de un campo que alcanzan para decidir si se guarda y cómo se identifica. */
export interface DatosCampo { etiqueta: string; nombre: string; tipo: string; tag: string; autocomplete: string; enFormularioConClave: boolean }

/** Dice si un campo se puede guardar: nunca secretos ni controles que no son de texto/selección. */
export const esCampoGuardable = (c: DatosCampo): boolean => {
  if (TIPOS_EXCLUIDOS.has(c.tipo)) return false;
  if (c.enFormularioConClave) return false;
  if (AUTOCOMPLETE_SENSIBLE.test(c.autocomplete)) return false;
  return !SENSIBLE.test(`${c.nombre} ${c.etiqueta}`);
};

/** Identificación estable del campo (sin el orden): tipo + nombre/id + etiqueta visible. */
export const claveBase = (c: DatosCampo): string => `${c.tag}|${c.tipo}|${c.nombre}|${c.etiqueta}`;

/** Añade el orden entre campos de igual identificación (p. ej. «Prefijo» de cada resolución). */
export const asignarClaves = (bases: string[]): string[] => {
  const vistos = new Map<string, number>();
  return bases.map((b) => { const n = vistos.get(b) ?? 0; vistos.set(b, n + 1); return `${b}#${n}`; });
};

/**
 * Decide si hay algo que restaurar: misma ruta, venimos de una recarga y el borrador es reciente.
 * @returns Los campos pendientes (vacío si no procede).
 */
export const camposARestaurar = (borrador: BorradorCampos | null, ruta: string, esRecarga: boolean, ahora: number): CampoGuardado[] => {
  if (!borrador || !esRecarga || borrador.ruta !== ruta) return [];
  if (ahora - borrador.guardadoEn > VIGENCIA_BORRADOR_MS || ahora < borrador.guardadoEn) return [];
  return Array.isArray(borrador.campos) ? borrador.campos : [];
};

// ---------------------------------------------------------------- DOM ----

type CampoEditable = HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement;
const SELECTOR_CAMPOS = 'input, select, textarea';

/** Campos que el usuario editó de verdad (eventos `isTrusted`), no los que la pantalla rellenó sola. */
const editados = new WeakSet<Element>();

const textoDeEtiqueta = (campo: CampoEditable): string => {
  const aria = campo.getAttribute('aria-label');
  if (aria) return aria.trim();
  const porFor = campo.id ? document.querySelector(`label[for="${CSS.escape(campo.id)}"]`) : null;
  const envolvente = porFor ?? campo.closest('label');
  if (!envolvente) return (campo.getAttribute('placeholder') ?? '').trim();
  const copia = envolvente.cloneNode(true) as HTMLElement;
  copia.querySelectorAll('input, select, textarea, option').forEach((n) => n.remove());
  return (copia.textContent ?? '').replace(/\s+/g, ' ').trim().slice(0, 80);
};

const datosDe = (campo: CampoEditable): DatosCampo => ({
  etiqueta: textoDeEtiqueta(campo),
  nombre: campo.name || campo.id || '',
  tipo: campo instanceof HTMLInputElement ? campo.type : campo.tagName.toLowerCase(),
  tag: campo.tagName,
  autocomplete: campo.getAttribute('autocomplete') ?? '',
  enFormularioConClave: Boolean(campo.closest('form')?.querySelector('input[type="password"]')),
});

/** Todos los campos del documento con su clave estable, en orden de aparición. */
const camposConClave = (): Array<{ campo: CampoEditable; datos: DatosCampo; clave: string }> => {
  const campos = Array.from(document.querySelectorAll<CampoEditable>(SELECTOR_CAMPOS));
  const datos = campos.map(datosDe);
  const claves = asignarClaves(datos.map(claveBase));
  return campos.map((campo, i) => ({ campo, datos: datos[i], clave: claves[i] }));
};

/** Guarda los campos editados de la pantalla actual. No lanza: un almacenamiento lleno o bloqueado se ignora. */
export const guardarCamposEditados = (): void => {
  try {
    const campos: CampoGuardado[] = [];
    for (const { campo, datos, clave } of camposConClave()) {
      if (!editados.has(campo) || !esCampoGuardable(datos)) continue;
      const esMarca = campo instanceof HTMLInputElement && (campo.type === 'checkbox' || campo.type === 'radio');
      if (!esMarca && campo.value.length > MAX_VALOR) continue;
      campos.push(esMarca ? { clave, valor: '', marcado: (campo as HTMLInputElement).checked } : { clave, valor: campo.value });
      if (campos.length >= MAX_CAMPOS) break;
    }
    if (!campos.length) { window.sessionStorage.removeItem(CLAVE_BORRADOR_CAMPOS); return; }
    const borrador: BorradorCampos = { ruta: window.location.pathname, guardadoEn: Date.now(), campos };
    window.sessionStorage.setItem(CLAVE_BORRADOR_CAMPOS, JSON.stringify(borrador));
  } catch { /* almacenamiento no disponible */ }
};

const leerYBorrarBorrador = (): BorradorCampos | null => {
  try {
    const crudo = window.sessionStorage.getItem(CLAVE_BORRADOR_CAMPOS);
    window.sessionStorage.removeItem(CLAVE_BORRADOR_CAMPOS);
    return crudo ? (JSON.parse(crudo) as BorradorCampos) : null;
  } catch { return null; }
};

const vinoDeRecarga = (): boolean => {
  const nav = performance.getEntriesByType?.('navigation')?.[0] as PerformanceNavigationTiming | undefined;
  return nav?.type === 'reload';
};

/** Escribe un valor como lo haría el usuario, para que React (campos controlados) lo registre. @returns true si quedó escrito. */
const escribir = (campo: CampoEditable, guardado: CampoGuardado): boolean => {
  if (campo instanceof HTMLInputElement && (campo.type === 'checkbox' || campo.type === 'radio')) {
    if (guardado.marcado && !campo.checked) campo.click();
    else if (!guardado.marcado && campo.checked && campo.type === 'checkbox') campo.click();
    return true;
  }
  if (campo.value === guardado.valor) return true;
  const prototipo = campo instanceof HTMLSelectElement ? HTMLSelectElement.prototype
    : campo instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
  Object.getOwnPropertyDescriptor(prototipo, 'value')?.set?.call(campo, guardado.valor);
  campo.dispatchEvent(new Event('input', { bubbles: true }));
  campo.dispatchEvent(new Event('change', { bubbles: true }));
  // Un <select> cuyas opciones aún no llegaron no acepta el valor: queda pendiente.
  return campo.value === guardado.valor;
};

/**
 * Arranca la conservación: escucha ediciones, guarda al descargar la página y, si venimos de una recarga, restaura
 * los campos pendientes cuando el DOM se queda quieto (hasta {@link PLAZO_RESTAURAR_MS}).
 * @returns Función que lo desactiva.
 */
export const iniciarConservacionCampos = (): (() => void) => {
  const alEditar = (e: Event): void => {
    if (e.isTrusted && e.target instanceof Element && e.target.matches(SELECTOR_CAMPOS)) editados.add(e.target);
  };
  document.addEventListener('input', alEditar, true);
  document.addEventListener('change', alEditar, true);
  window.addEventListener('pagehide', guardarCamposEditados);
  window.addEventListener('beforeunload', guardarCamposEditados);

  let pendientes = camposARestaurar(leerYBorrarBorrador(), window.location.pathname, vinoDeRecarga(), Date.now());
  let observador: MutationObserver | undefined;
  let quieta: number | undefined;
  let limite: number | undefined;

  const detener = (): void => {
    observador?.disconnect();
    window.clearTimeout(quieta);
    window.clearTimeout(limite);
    pendientes = [];
  };
  const aplicar = (): void => {
    if (!pendientes.length) { detener(); return; }
    const porClave = new Map(camposConClave().map((x) => [x.clave, x]));
    pendientes = pendientes.filter((g) => {
      const destino = porClave.get(g.clave);
      if (!destino || !esCampoGuardable(destino.datos)) return true;
      // Lo que el usuario ya tocó después de recargar manda sobre el borrador.
      if (editados.has(destino.campo)) return false;
      const quedo = escribir(destino.campo, g);
      if (quedo) editados.add(destino.campo);
      return !quedo;
    });
    if (!pendientes.length) detener();
  };
  const programar = (): void => { window.clearTimeout(quieta); quieta = window.setTimeout(aplicar, ESPERA_QUIETA_MS); };

  if (pendientes.length) {
    observador = new MutationObserver(programar);
    observador.observe(document.body, { childList: true, subtree: true });
    limite = window.setTimeout(detener, PLAZO_RESTAURAR_MS);
    programar();
  }

  return () => {
    detener();
    document.removeEventListener('input', alEditar, true);
    document.removeEventListener('change', alEditar, true);
    window.removeEventListener('pagehide', guardarCamposEditados);
    window.removeEventListener('beforeunload', guardarCamposEditados);
  };
};

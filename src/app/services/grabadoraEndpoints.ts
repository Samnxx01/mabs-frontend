/**
 * Grabadora de endpoints por vista.
 *
 * Registra, en memoria, cada API propia que el frontend consume mientras una vista está abierta (método + path
 * canónico). Con eso el sincronizador (solo rol DIOS) puede vincular al backend TODOS los endpoints de la vista de
 * una sola vez, en lugar de depender de que cada botón o modal se ejecute alguna vez ("modo aprendizaje" puro).
 *
 * No envía nada por sí sola: solo guarda. Los endpoints de modales todavía no abiertos los aporta el manifiesto
 * estático (`scripts/generar-manifiesto-endpoints.mjs`).
 */
export interface EndpointGrabado {
  method: string;
  path: string;
}

const MAX_POR_VISTA = 300;
/** Endpoints del propio mecanismo: nunca se vinculan a las vistas que los usan. */
const PREFIJOS_EXCLUIDOS = ['/api/seguridad/vinculaciones-automaticas'];

const ENCRYPTED_ID = /\/pid2_[A-Za-z0-9_-]{38}(?=\/|$)/g;
const UUID = /\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}(?=\/|$)/gi;
const OBJECT_ID = /\/[0-9a-f]{24}(?=\/|$)/gi;
const NUMERICO = /\/\d+(?=\/|$)/g;
const REFERIDO_TOKEN = /\/[a-f\d]{32}(?::|%3a)[a-f\d]{32,}(?=\/|$)/gi;

/**
 * Path de la API propia en su forma canónica (sin origen, query ni hash; identificadores → `:id`), o null si la URL
 * no es de la API propia o es del propio mecanismo.
 */
export const normalizarEndpoint = (url: string | undefined | null): string | null => {
  const texto = String(url || '').trim();
  if (!texto) return null;
  let ruta = texto;
  if (/^https?:\/\//i.test(texto)) {
    try {
      ruta = new URL(texto).pathname;
    } catch {
      return null;
    }
  }
  ruta = ruta.split(/[?#]/, 1)[0].replace(/\/+$/, '');
  if (!ruta.startsWith('/api/')) return null;
  ruta = ruta.replace(REFERIDO_TOKEN, '/:id').replace(ENCRYPTED_ID, '/:id').replace(UUID, '/:id').replace(OBJECT_ID, '/:id').replace(NUMERICO, '/:id');
  if (PREFIJOS_EXCLUIDOS.some((p) => ruta === p || ruta.startsWith(`${p}/`))) return null;
  return ruta;
};

const porVista = new Map<string, Map<string, EndpointGrabado>>();
const oyentes = new Set<(vista: string) => void>();

const vistaDeLaVentana = (): string =>
  (typeof window !== 'undefined' ? window.location.pathname : '').split('?')[0];

/** Registra un consumo de API de la vista abierta en este momento. */
export const grabarConsumo = (method: string | undefined, url: string | undefined | null, vistaConsumidora = getVistaConsumidoraActual()): void => {
  const path = normalizarEndpoint(url);
  if (!path) return;
  // La cabecera de la petición conserva el consumidor aun si se navega antes del interceptor.
  const vista = vistaConsumidora;
  if (!vista) return;
  const metodo = String(method || 'GET').toUpperCase();

  let grabados = porVista.get(vista);
  if (!grabados) {
    grabados = new Map();
    porVista.set(vista, grabados);
  }
  const clave = `${metodo} ${path}`;
  if (grabados.has(clave) || grabados.size >= MAX_POR_VISTA) return;
  grabados.set(clave, { method: metodo, path });
  oyentes.forEach((fn) => fn(vista));
};

export const obtenerGrabados = (vista: string): EndpointGrabado[] => [...(porVista.get(vista)?.values() ?? [])];

/** Avisa cuando se graba un endpoint nuevo (para volver a sincronizar cuando se abre un modal, por ejemplo). */
export const suscribirGrabacion = (fn: (vista: string) => void): (() => void) => {
  oyentes.add(fn);
  return () => {
    oyentes.delete(fn);
  };
};

// ── Componente (página) que se está mostrando: lo publica el DynamicRouter ───────────────────────────────
let componenteActual: string | null = null;
let rutaRegistradaActual: string | null = null;
const consumidores: Array<{ token: symbol; componente: string; ruta: string | null }> = [];
const oyentesConsumidor = new Set<() => void>();
const avisarConsumidor = () => oyentesConsumidor.forEach((fn) => fn());
export const setComponenteActual = (nombre: string | null, ruta: string | null = null): void => {
  componenteActual = nombre;
  rutaRegistradaActual = ruta;
  avisarConsumidor();
};
/** El último consumidor montado tiene prioridad; cerrar un modal restaura la página. */
export const registrarConsumidor = (componente: string, ruta: string | null = null): (() => void) => {
  const token = Symbol(componente);
  consumidores.push({ token, componente, ruta });
  avisarConsumidor();
  return () => {
    const indice = consumidores.findIndex((item) => item.token === token);
    if (indice >= 0) { consumidores.splice(indice, 1); avisarConsumidor(); }
  };
};
export const suscribirConsumidor = (fn: () => void): (() => void) => {
  oyentesConsumidor.add(fn);
  return () => { oyentesConsumidor.delete(fn); };
};
export const getComponenteActual = (): string | null => consumidores[consumidores.length - 1]?.componente ?? componenteActual;
/** Cadena de consumidores, del más interno a la página: permite heredar la vista del padre a un subcomponente sin ruta. */
export const getCadenaComponentes = (): string[] => [...new Set(
  [...consumidores.map((item) => item.componente).reverse(), componenteActual].filter((n): n is string => Boolean(n)),
)].slice(0, 10);
export const getVistaConsumidoraActual = (): string => consumidores[consumidores.length - 1]?.ruta || rutaRegistradaActual || vistaDeLaVentana();

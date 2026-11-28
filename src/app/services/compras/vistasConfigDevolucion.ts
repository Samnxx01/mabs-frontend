/**
 * Pestañas de "Configuración de devoluciones de compra" como vistas propias. Cada una es un componente registrable en
 * rutaSeguridad; así tiene sus APIs vinculadas y su alcance (roles y tenants) por separado.
 * Funciones puras: resuelven a qué ruta registrada corresponde cada componente.
 */

/** Componente de la pantalla que agrupa las pestañas (respaldo cuando una pestaña no tiene ruta propia). */
export const COMPONENTE_PANTALLA = 'ConfiguracionDevolucionesCompra';
const BASE_SUGERIDA = '/admin/inventario/compras/devoluciones/configuracion';

export interface PestanaConfigDevolucion {
  id: string;
  titulo: string;
  /** Nombre de archivo del componente: es el `component` que se registra en la ruta. */
  componente: string;
  pathSugerido: string;
}

const pestana = (id: string, titulo: string, componente: string): PestanaConfigDevolucion => ({
  id, titulo, componente, pathSugerido: `${BASE_SUGERIDA}/${id}`,
});

export const PESTANAS_CONFIG_DEVOLUCION: PestanaConfigDevolucion[] = [
  pestana('estados', 'Estados', 'ConfigDevolucionEstados'),
  pestana('transiciones', 'Transiciones', 'ConfigDevolucionTransiciones'),
  pestana('motivos', 'Motivos', 'ConfigDevolucionMotivos'),
  pestana('tipos', 'Tipos', 'ConfigDevolucionTipos'),
  pestana('reglas-aprobacion', 'Reglas de aprobación', 'ConfigDevolucionReglasAprobacion'),
  pestana('politicas', 'Políticas', 'ConfigDevolucionPoliticas'),
  pestana('general', 'General', 'ConfigDevolucionGeneral'),
];

/** Ruta mínima que se necesita para resolver (sirve tanto el árbol autorizado como el listado administrativo). */
export interface RutaConComponente {
  path?: string;
  component?: string;
  children?: RutaConComponente[];
}

const sinExtension = (componente = ''): string => componente.replace(/\.(tsx?|jsx?)$/i, '');
const conBarra = (path = ''): string => `/${path.replace(/^\/+|\/+$/g, '')}`;

/** Aplana un árbol de rutas. */
export function aplanarRutas<T extends RutaConComponente>(rutas: T[]): T[] {
  return rutas.flatMap((r) => [r, ...aplanarRutas((r.children ?? []) as T[])]);
}

/**
 * Path de la ruta registrada para un componente, TAL COMO está guardado (sin unirlo al del menú padre): el backend
 * identifica la vista comparando ese valor exacto. Devuelve undefined si no hay ruta o hay más de un path distinto.
 */
export function pathRegistrado(rutas: RutaConComponente[], componente: string): string | undefined {
  const paths = new Set(
    aplanarRutas(rutas)
      .filter((r) => r.path && sinExtension(r.component) === componente)
      .map((r) => conBarra(r.path)),
  );
  return paths.size === 1 ? [...paths][0] : undefined;
}

/** Vista con la que debe pedir sus APIs una pestaña: la suya o, si no está registrada, la de la pantalla. */
export function vistaDePestana(rutas: RutaConComponente[], componente: string): { vista?: string; componente: string; propia: boolean } {
  const propia = pathRegistrado(rutas, componente);
  if (propia) return { vista: propia, componente, propia: true };
  return { vista: pathRegistrado(rutas, COMPONENTE_PANTALLA), componente: COMPONENTE_PANTALLA, propia: false };
}

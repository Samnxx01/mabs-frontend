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

/** Pantallas del módulo (fuera de la configuración) que también declaran su vista. */
export const PANTALLAS_COMPRAS: PestanaConfigDevolucion[] = [
  { id: 'devoluciones', titulo: 'Devoluciones', componente: 'DevolucionesCompra', pathSugerido: '/admin/inventario/compras/devoluciones' },
  { id: 'notas', titulo: 'Notas crédito y débito', componente: 'NotasCompra', pathSugerido: '/admin/inventario/compras/notas' },
  { id: 'conceptos', titulo: 'Conceptos de nota', componente: 'ConceptosNotaCompra', pathSugerido: '/admin/inventario/compras/notas/conceptos' },
  { id: 'dian', titulo: 'Configuración DIAN', componente: 'ConfiguracionDian', pathSugerido: '/admin/dian/configuracion' },
];

/** Ruta mínima que se necesita para resolver (sirve tanto el árbol autorizado como el listado administrativo). */
export interface RutaConComponente {
  path?: string;
  /** Path en base de datos cuando `path` llega recortado (árbol del panel, sin `/admin`). */
  pathGuardado?: string;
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
      .map((r) => conBarra(r.pathGuardado || r.path)),
  );
  return paths.size === 1 ? [...paths][0] : undefined;
}

/** Vista con la que debe pedir sus APIs una pestaña: la suya o, si no está registrada, la de la pantalla. */
export function vistaDePestana(rutas: RutaConComponente[], componente: string, respaldo: string = COMPONENTE_PANTALLA): { vista?: string; componente: string; propia: boolean } {
  const propia = pathRegistrado(rutas, componente);
  if (propia) return { vista: propia, componente, propia: true };
  return { vista: pathRegistrado(rutas, respaldo), componente: respaldo, propia: false };
}

/** Ruta administrativa con lo necesario para resumir su alcance. */
export interface RutaConAlcance extends RutaConComponente {
  estadoRuta?: boolean;
  allowedRoles?: unknown[];
  formulariosConfig?: { habilitado?: boolean; modoAsignacion?: string; tenantIds?: unknown[] };
}

/** Fila del panel de alcance, lista para pintar. */
export interface FilaAlcance<T extends RutaConAlcance = RutaConAlcance> {
  titulo: string;
  componente: string;
  pathSugerido: string;
  /** Ruta registrada; null si no existe o si el componente está repetido. */
  ruta: T | null;
  repetidas: number;
  resumen: string;
}

const VISTAS_CON_ALCANCE = [
  { titulo: 'Pantalla completa', componente: COMPONENTE_PANTALLA, pathSugerido: BASE_SUGERIDA },
  ...PESTANAS_CONFIG_DEVOLUCION,
  ...PANTALLAS_COMPRAS,
];

/** Resumen del alcance por roles y tenants de una ruta. */
export function resumenAlcance(ruta: RutaConAlcance): string {
  const c = ruta.formulariosConfig;
  const tenants = !c?.habilitado
    ? 'Sin asignación por tenant'
    : c.modoAsignacion === 'TENANT' ? `${c.tenantIds?.length ?? 0} tenant(s)` : `Asignación: ${c.modoAsignacion}`;
  return `${ruta.allowedRoles?.length ?? 0} rol(es) · ${tenants}`;
}

/** Cruza las vistas del módulo con las rutas registradas. */
export function filasAlcance<T extends RutaConAlcance>(rutas: T[]): FilaAlcance<T>[] {
  return VISTAS_CON_ALCANCE.map((v) => {
    const coincidencias = rutas.filter((r) => sinExtension(r.component) === v.componente);
    const ruta = coincidencias.length === 1 ? coincidencias[0] : null;
    return {
      titulo: v.titulo, componente: v.componente, pathSugerido: v.pathSugerido,
      ruta, repetidas: coincidencias.length > 1 ? coincidencias.length : 0, resumen: ruta ? resumenAlcance(ruta) : '',
    };
  });
}

/**
 * Store de caché por clave del módulo devolución de compras / notas / DIAN (§12.1 y §12.2 del diseño).
 *
 * Qué hace:
 *  - Cachea resultados de services por clave (`devoluciones-compra:list:<filtros>`, `:detail:<id>`...).
 *  - Single-flight: si dos componentes piden la misma clave a la vez, sale una sola petición.
 *  - Invalidación por prefijo (la usan los eventos socket): la entrada queda "obsoleta" pero conserva el último
 *    dato (stale-while-revalidate), así la pantalla no parpadea ni vuelve a mostrar un skeleton.
 *  - Actualización optimista con rollback, SOLO para acciones baratas y reversibles (activar/desactivar catálogo,
 *    editar borrador). Las acciones contables nunca la usan.
 *
 * Regla de capas: este archivo NO llama HTTP; recibe el `fetcher` (un método de un service) desde el hook.
 * EN: Keyed cache store with single-flight, prefix invalidation (stale-while-revalidate) and optimistic rollback.
 */
import { registrarCacheSesion } from '@/app/services/sesion/cachesSesion';


/** Entrada inmutable de la caché: se reemplaza (nueva referencia) en cada cambio para `useSyncExternalStore`. */
export interface EntradaCache<T = unknown> {
  /** Último dato válido (puede estar obsoleto). */
  data: T | undefined;
  /** Último error de carga, ya traducido por el service. */
  error: unknown;
  /** True mientras hay una petición en vuelo. */
  cargando: boolean;
  /** True si un evento la invalidó y debe reconsultarse. */
  obsoleta: boolean;
  /** Marca de tiempo de la última carga exitosa (ms). */
  ts: number;
  /**
   * Contador de invalidaciones. Sube en cada `invalidar` aunque la entrada ya estuviera obsoleta: así el hook
   * reconsulta siempre (antes, si `obsoleta` ya era true, una invalidación nueva no cambiaba nada y la pantalla
   * se quedaba con el estado viejo, p. ej. botones de BORRADOR tras enviar la devolución).
   * EN: Invalidation counter; bumps on every invalidation so consumers always refetch.
   */
  invalidaciones: number;
}

/** Entrada vacía compartida: referencia estable para claves nunca cargadas. */
const ENTRADA_VACIA: EntradaCache = Object.freeze({ data: undefined, error: null, cargando: false, obsoleta: true, ts: 0, invalidaciones: 0 });

type Escucha = () => void;

/** Opciones de {@link ComprasCacheStore.cargar}. */
export interface OpcionesCarga {
  /** Vida del dato en ms antes de considerarse vencido por tiempo (por defecto 60 s). */
  ttlMs?: number;
  /** Ignora la caché y reconsulta. */
  forzar?: boolean;
}

const TTL_POR_DEFECTO_MS = 60_000;

class ComprasCacheStore {
  private readonly entradas = new Map<string, EntradaCache>();
  private readonly enVuelo = new Map<string, { promesa: Promise<unknown>; control: AbortController }>();
  private readonly retenciones = new Map<string, number>();
  private readonly escuchas = new Set<Escucha>();
  private generacion = 0;

  /** Suscripción para `useSyncExternalStore`. @returns función que cancela la suscripción. */
  suscribir = (escucha: Escucha): (() => void) => {
    this.escuchas.add(escucha);
    return () => { this.escuchas.delete(escucha); };
  };

  /** Notifica a todos los suscriptores (los hooks comparan por referencia de la entrada de su clave). */
  private notificar(): void { this.escuchas.forEach((e) => e()); }

  /** Lee la entrada de una clave (referencia estable si no cambió). */
  leer = <T = unknown>(clave: string): EntradaCache<T> => (this.entradas.get(clave) as EntradaCache<T> | undefined) ?? (ENTRADA_VACIA as EntradaCache<T>);

  private escribir(clave: string, parcial: Partial<EntradaCache>): void {
    this.entradas.set(clave, { ...this.leer(clave), ...parcial });
    this.notificar();
  }

  /** ¿La entrada sirve tal cual? (existe, no está obsoleta y no venció el TTL). */
  private vigente(clave: string, ttlMs: number): boolean {
    const e = this.entradas.get(clave);
    return Boolean(e && e.data !== undefined && !e.obsoleta && Date.now() - e.ts < ttlMs);
  }

  /**
   * Carga una clave: devuelve la caché si está vigente, reutiliza la petición en vuelo o dispara una nueva.
   * @param clave Clave de caché.
   * @param fetcher Función del service; recibe la señal de cancelación.
   * @param opciones TTL y `forzar`.
   * @returns El dato cargado.
   */
  cargar<T>(clave: string, fetcher: (signal: AbortSignal) => Promise<T>, opciones: OpcionesCarga = {}): Promise<T> {
    const ttl = opciones.ttlMs ?? TTL_POR_DEFECTO_MS;
    if (!opciones.forzar && this.vigente(clave, ttl)) return Promise.resolve(this.leer<T>(clave).data as T);
    const previa = this.enVuelo.get(clave);
    if (previa) return previa.promesa as Promise<T>;
    const control = new AbortController();
    const generacion = this.generacion;
    this.escribir(clave, { cargando: true, error: null });
    const promesa = fetcher(control.signal)
      .then((data) => {
        if (generacion !== this.generacion) return data;
        // Si la clave se invalidó mientras volaba la petición, el dato podría ser viejo: se marca obsoleta de nuevo.
        const invalidadaEnVuelo = this.enVuelo.get(clave)?.control !== control;
        this.escribir(clave, { data, cargando: false, obsoleta: invalidadaEnVuelo, ts: Date.now(), error: null });
        return data;
      })
      .catch((error: unknown) => {
        if (generacion !== this.generacion) throw error;
        this.escribir(clave, control.signal.aborted ? { cargando: false } : { cargando: false, error });
        throw error;
      })
      .finally(() => { if (this.enVuelo.get(clave)?.control === control) this.enVuelo.delete(clave); });
    this.enVuelo.set(clave, { promesa, control });
    return promesa;
  }

  /**
   * Marca como obsoletas las claves que empiezan por el prefijo. Conserva el dato para stale-while-revalidate.
   * Si había una petición en vuelo se desvincula (su resultado se marca obsoleto al llegar).
   * @param prefijo Prefijo de clave; `'*'` invalida todo.
   */
  invalidar(prefijo: string): void {
    let cambio = false;
    for (const [clave, entrada] of this.entradas) {
      if (prefijo !== '*' && !clave.startsWith(prefijo)) continue;
      this.enVuelo.delete(clave);
      this.entradas.set(clave, { ...entrada, obsoleta: true, invalidaciones: (entrada.invalidaciones ?? 0) + 1 });
      cambio = true;
    }
    if (cambio) this.notificar();
  }

  /** Elimina entradas por prefijo (p. ej. al cerrar sesión). */
  descartar(prefijo: string): void {
    for (const clave of [...this.entradas.keys()]) if (clave.startsWith(prefijo)) this.entradas.delete(clave);
    this.notificar();
  }

  /** Borra todo y cancela lo que esté en vuelo (cambio de sesión): nada de la sesión anterior vuelve a escribirse. */
  vaciar(): void {
    this.generacion += 1;
    for (const { control } of this.enVuelo.values()) control.abort();
    this.enVuelo.clear();
    this.entradas.clear();
    this.notificar();
  }

  /** Reemplaza el dato de una clave con una función pura. @returns función de rollback al dato previo. */
  actualizarOptimista<T>(clave: string, actualizar: (previo: T) => T): () => void {
    const previa = this.entradas.get(clave) as EntradaCache<T> | undefined;
    if (!previa || previa.data === undefined) return () => undefined;
    this.escribir(clave, { data: actualizar(previa.data) });
    return () => { this.entradas.set(clave, previa); this.notificar(); };
  }

  /** Cuenta un consumidor activo de la clave (para no cancelar lo que otro componente está esperando). */
  retener(clave: string): void { this.retenciones.set(clave, (this.retenciones.get(clave) ?? 0) + 1); }

  /** Libera un consumidor; si nadie más espera la clave y sigue en vuelo, cancela la petición (HTTP abortado). */
  liberar(clave: string): void {
    const restantes = (this.retenciones.get(clave) ?? 1) - 1;
    if (restantes > 0) { this.retenciones.set(clave, restantes); return; }
    this.retenciones.delete(clave);
    const vuelo = this.enVuelo.get(clave);
    if (vuelo) { this.enVuelo.delete(clave); vuelo.control.abort(); }
  }
}

/** Instancia única del store del módulo de compras. */
export const comprasCacheStore = new ComprasCacheStore();
registrarCacheSesion(() => comprasCacheStore.vaciar());

/** Prefijos de clave por dominio (única fuente; los hooks y la invalidación usan estas constantes). */
export const CLAVES_COMPRAS = {
  devolucionesLista: 'devoluciones-compra:list:',
  devolucionDetalle: 'devoluciones-compra:detail:',
  devolucionDisponible: 'devoluciones-compra:disponible:',
  notaLineasOrden: 'notas-compra:lineas-orden:',
  devolucionesTodo: 'devoluciones-compra:',
  notasLista: 'notas-compra:list:',
  notaDetalle: 'notas-compra:detail:',
  notasResumen: 'notas-compra:resumen:',
  notasTodo: 'notas-compra:',
  catalogos: 'catalogos-devolucion:',
  /** Roles elegibles como aprobadores; prefijo propio para que guardar un catálogo no los vuelva a pedir. */
  rolesAprobadores: 'roles-aprobadores-devolucion',
  /** Órdenes, recepciones y facturas de proveedor para los selectores de referencia. */
  documentosReferencia: 'documentos-referencia-compra:',
  dianTodo: 'dian:',
  dianConfig: 'dian:config',
  dianVersiones: 'dian:versiones',
  dianAlertas: 'dian:alertas',
} as const;

/** Serializa filtros de forma estable (claves ordenadas, sin vacíos) para armar claves de caché. */
export const claveFiltros = (filtros: Record<string, unknown>): string => JSON.stringify(
  Object.keys(filtros).sort().reduce<Record<string, unknown>>((acc, k) => {
    const v = filtros[k];
    if (v !== undefined && v !== null && v !== '') acc[k] = v;
    return acc;
  }, {}),
);

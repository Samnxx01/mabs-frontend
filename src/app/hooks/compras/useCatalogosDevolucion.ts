/**
 * Hooks de catálogos de devolución/notas (§3, §9.3 y §12.3 pantallas 3 y 4).
 *
 *  - `useCatalogosDevolucion`: motivos y tipos ACTIVOS para selects; se cargan una vez (TTL largo) y se refrescan
 *    por `parametrizacion:invalidada` / `inventario:invalidado` (ver `comprasInvalidacion`).
 *  - `useCatalogoCrud`: lista + guardar + activar/desactivar de un catálogo cualquiera (devolución o conceptos de nota).
 *    Activar/desactivar es OPTIMISTA con rollback (acción barata y reversible, §12.2); guardar no lo es.
 *  - `useConfigGeneralDevolucion`: configuración general §3.6, semilla y validación del flujo.
 * EN: Catalog hooks (select options, generic CRUD with optimistic toggle, general config).
 *
 * Services y momento de llamada:
 * - useCatalogosDevolucion: listarCatalogo('motivos') y ('tipos') con soloActivos, en paralelo al montar.
 * - useConceptosNotaActivos: notaCompraService#listarConceptos al montar; filtra los activos en el cliente.
 * - useCatalogoCrud: carga al montar; para transiciones pide transiciones y DESPUÉS estados (cascada). guardar y activar por acción.
 * - useConfigGeneralDevolucion: obtenerConfigGeneral al montar; guardarConfigGeneral, ejecutarSemilla y validarFlujo por acción.
 * Caché: stores/comprasCacheStore.ts, TTL 10 min. Limpieza: useConsultaCache libera la clave al desmontar.
 */
import { useCallback, useState } from 'react';
import {
  cambiarActivoCatalogo, enriquecerTransiciones, ejecutarSemilla, guardarCatalogo, guardarConfigGeneral, listarCatalogo,
  obtenerConfigGeneral, validarFlujo, listarOpcionesProveedores,
  normalizarOrdenCatalogos,
  type ConfigGeneralDevolucion, type FilaCatalogo, type RecursoCatalogo, type ValidacionFlujo,
} from '@/app/services/compras/catalogosDevolucionService';
import { cambiarActivoConcepto, guardarConcepto, listarConceptos } from '@/app/services/compras/notaCompraService';
import { ErrorCompras, traducirErrorCompras } from '@/app/services/compras/erroresComprasService';
import { CLAVES_COMPRAS, comprasCacheStore } from '@/app/stores/comprasCacheStore';
import { useConsultaCache } from './useConsultaCache';

const TTL_CATALOGO_MS = 10 * 60_000;
const claveCatalogo = (nombre: string): string => `${CLAVES_COMPRAS.catalogos}${nombre}`;

/** Motivos y tipos activos para los selects de creación. */
export function useCatalogosDevolucion() {
  const motivos = useConsultaCache<FilaCatalogo[]>(claveCatalogo('motivos:activos'), (s) => listarCatalogo('motivos', { soloActivos: true }, s), { ttlMs: TTL_CATALOGO_MS });
  const tipos = useConsultaCache<FilaCatalogo[]>(claveCatalogo('tipos:activos'), (s) => listarCatalogo('tipos', { soloActivos: true }, s), { ttlMs: TTL_CATALOGO_MS });
  return { motivos: motivos.data ?? [], tipos: tipos.data ?? [], cargando: motivos.cargando || tipos.cargando, error: motivos.error ?? tipos.error };
}

/** Proveedores y tipos de proveedor para los selectores de políticas. La clave cuelga de catálogos: se refresca por socket. */
export function useOpcionesProveedores() {
  const c = useConsultaCache(claveCatalogo('proveedores:opciones'), () => listarOpcionesProveedores(), { ttlMs: TTL_CATALOGO_MS });
  return { proveedores: c.data?.proveedores ?? [], tipos: c.data?.tipos ?? [], cargando: c.cargando, error: c.error, recargar: c.recargar };
}

/** Conceptos de nota activos para selects (importar XML / nota de ajuste). */
export function useConceptosNotaActivos() {
  const c = useConsultaCache<FilaCatalogo[]>(claveCatalogo('conceptos-nota:lista'), (s) => listarConceptos({}, s), { ttlMs: TTL_CATALOGO_MS });
  return { conceptos: (c.data ?? []).filter((x) => x.activo), cargando: c.cargando };
}

/** Funciones que describen de dónde sale/dónde se guarda un catálogo (devolución o conceptos de nota). */
interface FuentesCatalogo {
  clave: string;
  cargar: (signal: AbortSignal) => Promise<FilaCatalogo[]>;
  guardar: (id: string | null, valores: Record<string, unknown>) => Promise<FilaCatalogo>;
  cambiarActivo: (id: string, activo: boolean) => Promise<FilaCatalogo>;
}

/** Fuentes de un catálogo de devolución. Las transiciones se enriquecen con los códigos de estado. */
const fuentesDe = (recurso: RecursoCatalogo): FuentesCatalogo => ({
  clave: claveCatalogo(`${recurso}:lista`),
  cargar: async (signal) => {
    const filas = await listarCatalogo(recurso, {}, signal);
    if (recurso !== 'transiciones') return filas;
    return enriquecerTransiciones(filas, await listarCatalogo('estados', {}, signal));
  },
  guardar: (id, v) => guardarCatalogo(recurso, id, v),
  cambiarActivo: (id, a) => cambiarActivoCatalogo(recurso, id, a),
});

/** Fuentes de los conceptos de nota (pantalla 4). */
export const FUENTES_CONCEPTOS: FuentesCatalogo = {
  clave: claveCatalogo('conceptos-nota:lista'),
  cargar: (signal) => listarConceptos({}, signal),
  guardar: guardarConcepto,
  cambiarActivo: cambiarActivoConcepto,
};

/**
 * CRUD genérico de un catálogo.
 * @param fuentes Fuentes (`fuentesDe(recurso)` o `FUENTES_CONCEPTOS`); debe ser estable entre renders.
 */
export function useCatalogoCrud(fuentes: FuentesCatalogo) {
  const consulta = useConsultaCache<FilaCatalogo[]>(fuentes.clave, fuentes.cargar, { ttlMs: TTL_CATALOGO_MS });
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState<ErrorCompras | null>(null);

  const guardar = useCallback(async (id: string | null, valores: Record<string, unknown>): Promise<boolean> => {
    setGuardando(true);
    setError(null);
    try {
      await fuentes.guardar(id, valores);
      comprasCacheStore.invalidar(fuentes.clave);
      return true;
    } catch (e) {
      setError(traducirErrorCompras(e));
      return false;
    } finally {
      setGuardando(false);
    }
  }, [fuentes]);

  /** Optimista: la fila cambia ya; si el servidor rechaza, se revierte y se muestra el error. */
  const alternarActivo = useCallback(async (fila: FilaCatalogo): Promise<void> => {
    setError(null);
    const rollback = comprasCacheStore.actualizarOptimista<FilaCatalogo[]>(fuentes.clave, (filas) => (
      filas.map((f) => (f.id === fila.id ? { ...f, activo: !fila.activo, datos: { ...f.datos, activo: !fila.activo } } : f))));
    try {
      await fuentes.cambiarActivo(fila.id, !fila.activo);
      comprasCacheStore.invalidar(fuentes.clave);
    } catch (e) {
      rollback();
      setError(traducirErrorCompras(e));
    }
  }, [fuentes]);

  return { filas: consulta.data ?? [], cargando: consulta.cargando, refrescando: consulta.refrescando, errorCarga: consulta.error, error, guardando, guardar, alternarActivo, recargar: consulta.recargar };
}

const cacheFuentes = new Map<RecursoCatalogo, FuentesCatalogo>();
/** Devuelve siempre el mismo objeto de fuentes para un recurso (estabilidad de referencia para los hooks). */
const fuentesPorRecurso = (recurso: RecursoCatalogo): FuentesCatalogo => {
  let f = cacheFuentes.get(recurso);
  if (!f) { f = fuentesDe(recurso); cacheFuentes.set(recurso, f); }
  return f;
};

/** CRUD de un catálogo de devolución por nombre de recurso. */
export function useCatalogoDevolucionCrud(recurso: RecursoCatalogo) {
  return useCatalogoCrud(fuentesPorRecurso(recurso));
}

/** Configuración general (§3.6) + semilla + validación del flujo. */
export function useConfigGeneralDevolucion() {
  const consulta = useConsultaCache<ConfigGeneralDevolucion>(claveCatalogo('general'), (s) => obtenerConfigGeneral(s), { ttlMs: TTL_CATALOGO_MS });
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState<ErrorCompras | null>(null);
  const [mensaje, setMensaje] = useState('');
  const [validacion, setValidacion] = useState<ValidacionFlujo | null>(null);
  const normalizarOrden = useCallback(async (): Promise<void> => {
    setGuardando(true); setError(null); setMensaje('');
    try {
      await normalizarOrdenCatalogos();
      comprasCacheStore.invalidar(CLAVES_COMPRAS.catalogos);
      setMensaje('Órdenes existentes actualizados en todos los catálogos. Las nuevas entradas reciben su consecutivo automáticamente.');
    } catch (e) { setError(traducirErrorCompras(e)); } finally { setGuardando(false); }
  }, []);

  const guardar = useCallback(async (valores: Partial<ConfigGeneralDevolucion>): Promise<boolean> => {
    setGuardando(true); setError(null); setMensaje('');
    try {
      await guardarConfigGeneral(valores);
      comprasCacheStore.invalidar(claveCatalogo('general'));
      setMensaje('Configuración guardada.');
      return true;
    } catch (e) { setError(traducirErrorCompras(e)); return false; } finally { setGuardando(false); }
  }, []);

  const sembrar = useCallback(async (): Promise<void> => {
    setGuardando(true); setError(null); setMensaje('');
    try {
      await ejecutarSemilla();
      comprasCacheStore.invalidar(CLAVES_COMPRAS.catalogos);
      setMensaje('Semilla ejecutada: órdenes existentes actualizados y catálogos faltantes creados.');
    } catch (e) { setError(traducirErrorCompras(e)); } finally { setGuardando(false); }
  }, []);

  const validar = useCallback(async (): Promise<void> => {
    setError(null);
    try { setValidacion(await validarFlujo()); } catch (e) { setError(traducirErrorCompras(e)); }
  }, []);

  return { config: consulta.data, cargando: consulta.cargando, errorCarga: consulta.error, guardando, error, mensaje, validacion, guardar, sembrar, validar, normalizarOrden };
}

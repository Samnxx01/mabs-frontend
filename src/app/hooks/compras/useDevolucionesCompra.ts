/**
 * Hooks de la pantalla "Devoluciones a proveedor" (§12.3 punto 1): lista con filtros en servidor, detalle con
 * acciones y creación desde una recepción. Orquestan store + service; no tienen markup ni tocan el DOM.
 *
 * Reglas: filtros con debounce de 300 ms y cancelación de la petición anterior (vía clave de caché); botones de
 * acción salen de `transiciones` (API); acciones contables sin optimismo (bloqueo `procesando` hasta la respuesta).
 * EN: Hooks for supplier purchase returns: list, detail+actions and creation.
 *
 * Hooks y services:
 * - useDevolucionesCompra: listarDevoluciones al montar y al cambiar filtros; prefetch con obtenerDevolucion. Entrega data, cargando, refrescando, error.
 * - useDevolucionCompra(id): obtenerDevolucion cuando hay id; ejecutarAccionDevolucion por acción. Entrega devolucion, transiciones, procesando, errores.
 * - useCrearDevolucion: listarComprobantesEntradaMovimientos al montar (caché 2 min), obtenerDisponibleRecepcion al elegir recepción;
 *   validarCreacion y crearDevolucion al guardar.
 * Limpieza: useConsultaCache libera la clave al desmontar; el prefetch y las acciones en curso no se cancelan.
 */
import { useCallback, useMemo, useState } from 'react';
import type { FilaCatalogo } from '@/app/services/compras/catalogosDevolucionService';
import inventarioService from '@/app/services/inventarioService';
import {
  avisoCantidad, calcularTotalesSeleccion, crearDevolucion, ejecutarAccionDevolucion, listarDevoluciones, maximoDevolvible, obtenerDevolucion,
  obtenerDisponibleRecepcion, validarCreacion,
  type DetalleDevolucion, type DevolucionFiltros, type DevolucionVista, type PaginaDevoluciones, type SeleccionItem, type TransicionVista,
} from '@/app/services/compras/devolucionCompraService';
import { ErrorCompras, esConflictoDeEstado, traducirErrorCompras } from '@/app/services/compras/erroresComprasService';
import { CLAVES_COMPRAS, claveFiltros, comprasCacheStore } from '@/app/stores/comprasCacheStore';
import { useConsultaCache } from './useConsultaCache';
import { useDebouncedValue } from './useDebouncedValue';

const LIMITE_POR_DEFECTO = 20;
/** El detalle cambia por eventos socket; el TTL corto solo cubre pérdidas de evento. */
const TTL_DETALLE_MS = 30_000;

/**
 * Precarga el detalle (hover sobre una fila o entrada a la ruta). Falla en silencio: es solo una optimización.
 * @param id Id público de la devolución.
 */
export function prefetchDetalleDevolucion(id: string): void {
  if (!id) return;
  comprasCacheStore.cargar(`${CLAVES_COMPRAS.devolucionDetalle}${id}`, (s) => obtenerDevolucion(id, s), { ttlMs: TTL_DETALLE_MS }).catch(() => undefined);
}

/** Lista paginada y filtrada en el servidor. */
export function useDevolucionesCompra() {
  const [filtros, setFiltros] = useState<DevolucionFiltros>({ page: 1, limit: LIMITE_POR_DEFECTO });
  // Debounce sobre TODOS los filtros: escribir en "número" no dispara una petición por pulsación.
  const filtrosEstables = useDebouncedValue(filtros);
  const clave = `${CLAVES_COMPRAS.devolucionesLista}${claveFiltros({ ...filtrosEstables })}`;
  const consulta = useConsultaCache<PaginaDevoluciones>(clave, (s) => listarDevoluciones(filtrosEstables, s));

  /** Cambia un filtro y vuelve a la página 1 (los filtros nuevos invalidan la paginación). */
  const cambiarFiltro = useCallback((campo: keyof DevolucionFiltros, valor: string) => {
    setFiltros((f) => ({ ...f, [campo]: valor, page: 1 }));
  }, []);
  const irAPagina = useCallback((page: number) => setFiltros((f) => ({ ...f, page: Math.max(1, page) })), []);
  const limpiar = useCallback(() => setFiltros({ page: 1, limit: LIMITE_POR_DEFECTO }), []);

  return { ...consulta, filtros, cambiarFiltro, irAPagina, limpiar, prefetchDetalle: prefetchDetalleDevolucion };
}

/**
 * Detalle de una devolución + ejecución de transiciones.
 * @param id Id público; `''` desactiva la carga.
 */
export function useDevolucionCompra(id: string) {
  const claveDetalle = id ? `${CLAVES_COMPRAS.devolucionDetalle}${id}` : '';
  const consulta = useConsultaCache<DetalleDevolucion>(claveDetalle, (s) => obtenerDevolucion(id, s), { ttlMs: TTL_DETALLE_MS });
  const [procesando, setProcesando] = useState<string | null>(null);
  const [errorAccion, setErrorAccion] = useState<ErrorCompras | null>(null);
  const [mensajeExito, setMensajeExito] = useState('');

  /**
   * Ejecuta una transición. NO optimista: el botón queda bloqueado (`procesando = slug`) hasta que el servidor responde.
   * Tras el éxito se invalida detalle + listas (el evento socket hará lo mismo en otras sesiones).
   */
  const ejecutar = useCallback(async (transicion: TransicionVista, extra: { comentario?: string; notaCompraId?: string } = {}): Promise<boolean> => {
    if (!id || procesando) return false;
    setProcesando(transicion.slug);
    setErrorAccion(null);
    setMensajeExito('');
    try {
      const r = await ejecutarAccionDevolucion({ id, accion: transicion.accion, ...extra });
      setMensajeExito(r.idempotente ? 'La acción ya estaba aplicada.' : `${transicion.etiqueta}: completada.`);
      return true;
    } catch (error) {
      const e = traducirErrorCompras(error);
      setErrorAccion(e);
      return false;
    } finally {
      // Éxito o 409 (estado cambió en otro lado): se reconsulta para mostrar el estado y botones reales.
      comprasCacheStore.invalidar(claveDetalle);
      comprasCacheStore.invalidar(CLAVES_COMPRAS.devolucionesLista);
      setProcesando(null);
    }
  }, [id, procesando, claveDetalle]);

  const limpiarMensajes = useCallback(() => { setErrorAccion(null); setMensajeExito(''); }, []);
  const conflicto = errorAccion ? esConflictoDeEstado(errorAccion) : false;

  return {
    devolucion: consulta.data?.devolucion as DevolucionVista | undefined,
    transiciones: consulta.data?.transiciones ?? [],
    cargando: consulta.cargando,
    refrescando: consulta.refrescando,
    error: consulta.error,
    recargar: consulta.recargar,
    procesando, mensajeExito, conflicto, ejecutar, limpiarMensajes,
    // Falta de stock es un aviso para el usuario, no un fallo: se entrega aparte del error.
    errorAccion: errorAccion?.codigo === 'STOCK_INSUFICIENTE' ? null : errorAccion,
    avisoAccion: errorAccion?.codigo === 'STOCK_INSUFICIENTE' ? errorAccion.message : '',
  };
}

/** Recepción seleccionable al crear (reutiliza el listado de comprobantes de entrada de inventario). */
export interface RecepcionOpcion { id: string; etiqueta: string }

/** Crear devolución desde una recepción (precarga lo disponible). */
export function useCrearDevolucion(onCreada?: (id: string) => void, tipos: FilaCatalogo[] = []) {
  const [recepcionId, setRecepcionId] = useState('');
  const [tipoDevolucionId, setTipoDevolucionId] = useState('');
  const [motivoId, setMotivoId] = useState('');
  const [observacion, setObservacion] = useState('');
  const [cantidades, setCantidades] = useState<Record<number, string>>({});
  const [errores, setErrores] = useState<string[]>([]);
  const [guardando, setGuardando] = useState(false);

  const recepciones = useConsultaCache<RecepcionOpcion[]>('devoluciones-compra:recepciones-opciones', async () => {
    const filas = await inventarioService.listarComprobantesEntradaMovimientos();
    return filas.map((r) => ({ id: r.recepcionId, etiqueta: `${r.numeroRecepcion}${r.proveedorNombre ? ` · ${r.proveedorNombre}` : ''}` }));
  }, { ttlMs: 120_000 });
  const disponible = useConsultaCache(recepcionId ? `${CLAVES_COMPRAS.devolucionDisponible}${recepcionId}` : '', (s) => obtenerDisponibleRecepcion(recepcionId, s), { ttlMs: 30_000 });

  const seleccion: SeleccionItem[] = useMemo(() => Object.entries(cantidades)
    .map(([i, c]) => ({ recepcionItemIndex: Number(i), cantidad: Number(c) }))
    .filter((x) => x.cantidad > 0), [cantidades]);
  // Memoizado: se recalcula solo si cambian las cantidades o lo disponible (§12.2).
  const totales = useMemo(() => calcularTotalesSeleccion(seleccion, disponible.data ?? []), [seleccion, disponible.data]);

  // Mientras no se elija tipo se asume que mueve inventario (el límite más estricto).
  const afectaInventario = tipos.find((t) => t.id === tipoDevolucionId)?.datos.afectaInventario !== false;
  const lineas = useMemo(
    () => (disponible.data ?? []).map((d) => ({
      ...d,
      maximo: maximoDevolvible(d, afectaInventario),
      aviso: avisoCantidad(d, Number(cantidades[d.recepcionItemIndex] ?? 0), afectaInventario),
    })),
    [disponible.data, afectaInventario, cantidades],
  );

  const elegirRecepcion = useCallback((id: string) => { setRecepcionId(id); setCantidades({}); setErrores([]); }, []);
  const cambiarCantidad = useCallback((indice: number, valor: string) => setCantidades((c) => ({ ...c, [indice]: valor })), []);

  const crear = useCallback(async (): Promise<void> => {
    const input = { tipoDevolucionId, motivoId, recepcionId, items: seleccion, observacion: observacion.trim() || undefined };
    const locales = validarCreacion(input, disponible.data ?? [], afectaInventario);
    if (locales.length) { setErrores(locales); return; }
    setGuardando(true);
    setErrores([]);
    try {
      const creada = await crearDevolucion(input);
      comprasCacheStore.invalidar(CLAVES_COMPRAS.devolucionesLista);
      comprasCacheStore.invalidar(CLAVES_COMPRAS.devolucionDisponible);
      onCreada?.(creada.id);
    } catch (error) {
      setErrores([traducirErrorCompras(error).message]);
    } finally {
      setGuardando(false);
    }
  }, [tipoDevolucionId, motivoId, recepcionId, seleccion, observacion, disponible.data, afectaInventario, onCreada]);

  return {
    recepciones: recepciones.data ?? [], cargandoRecepciones: recepciones.cargando,
    disponible: lineas, cargandoDisponible: disponible.cargando,
    valores: { recepcionId, tipoDevolucionId, motivoId, observacion, cantidades },
    elegirRecepcion, setTipoDevolucionId, setMotivoId, setObservacion, cambiarCantidad,
    totales, errores, guardando, crear,
  };
}

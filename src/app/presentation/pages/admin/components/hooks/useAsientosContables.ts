import React from 'react';
import inventarioService, { type AsientoContable, type AsientosPage, type VisorContableParametros, type VistaAsientos } from '@/app/services/inventarioService';
import { ASIENTOS_BROWSER_EVENT, INVENTARIO_BROWSER_EVENT } from '@/app/realtime/dataRealtime';
import { useVisorContable } from './useVisorContable';
import { useAjustarAlCambiar } from '../../hooks/useAjustarAlCambiar';

export type VistaContable = VistaAsientos | 'comprobantes';

const VACIA: AsientosPage = { data: [], total: 0, page: 1, limit: 50, resumen: { totalAsientos: 0 }, pendientes: [] };

/**
 * Estado del visualizador de asientos: vista, periodo (año y mes), búsqueda, paginación y asiento abierto. Se
 * refresca con los avisos del socket (inventario y diario contable), sin sondeo.
 */
export function useAsientosContables() {
  const visor = useVisorContable();
  const [vista, setVista] = React.useState<VistaContable>('asientos');
  /** null = sigue el periodo inicial parametrizado. En el mes, 0 = todo el año. */
  const [anioElegido, setAnio] = React.useState<number | null>(null);
  const [mesElegido, setMes] = React.useState<number | null>(null);
  const anio = anioElegido ?? visor.config.periodo.anio;
  const mesPedido = mesElegido ?? visor.config.periodo.mes;
  const mes = mesPedido || (visor.config.permitirTodoElAnio ? 0 : 1);
  const [texto, setTexto] = React.useState('');
  const [q, setQ] = React.useState('');
  const [page, setPage] = React.useState(1);
  const [pagina, setPagina] = React.useState<AsientosPage>(VACIA);
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState('');
  const [seleccionado, setSeleccionado] = React.useState<AsientoContable | null>(null);
  /** Descarta respuestas que lleguen después de cambiar el filtro. */
  const turno = React.useRef(0);

  /** null mientras no se conozca la parametrización: todavía no se consulta. */
  const periodo = React.useMemo(
    () => (visor.listo ? { anio, mes: mes || undefined } : null),
    [visor.listo, anio, mes],
  );

  /** Solo se consulta en las vistas de asientos y con el periodo ya conocido. */
  const puedeCargar = vista !== 'comprobantes' && periodo !== null;

  /** Lee la página; quien la invoque decide si marca `loading` antes. */
  const leer = React.useCallback(async () => {
    if (vista === 'comprobantes' || !periodo) return;
    const propio = ++turno.current;
    try {
      const respuesta = await inventarioService.listarAsientosContables({ vista, page, q, ...periodo });
      if (propio === turno.current) setPagina(respuesta);
    } catch (err) {
      if (propio !== turno.current) return;
      setPagina(VACIA);
      setError(err instanceof Error ? err.message : 'No se pudieron cargar los asientos contables.');
    } finally {
      if (propio === turno.current) setLoading(false);
    }
  }, [vista, page, q, periodo]);

  /** Recarga marcando `loading` (avisos del socket y navegador). */
  const cargar = React.useCallback(async () => {
    if (!puedeCargar) return;
    setLoading(true);
    setError('');
    await leer();
  }, [puedeCargar, leer]);

  // Marca la carga durante el render cuando cambia la consulta (sin cascada desde el efecto).
  useAjustarAlCambiar([leer], () => { if (puedeCargar) { setLoading(true); setError(''); } }, { incluirMontaje: true });
  // eslint-disable-next-line react-hooks/set-state-in-effect -- carga asíncrona: la función escribe el estado al resolver la petición y el análisis estático la trata como síncrona; no hay reinicio síncrono que mover al render
  React.useEffect(() => { void leer(); }, [leer]);

  React.useEffect(() => {
    const refrescar = () => { void cargar(); };
    window.addEventListener(ASIENTOS_BROWSER_EVENT, refrescar);
    window.addEventListener(INVENTARIO_BROWSER_EVENT, refrescar);
    return () => {
      window.removeEventListener(ASIENTOS_BROWSER_EVENT, refrescar);
      window.removeEventListener(INVENTARIO_BROWSER_EVENT, refrescar);
    };
  }, [cargar]);

  /** Todo cambio de filtro vuelve a la primera página y vacía la lista anterior. */
  const alFiltrar = <T,>(aplicar: (valor: T) => void) => (valor: T) => {
    setPage(1);
    setPagina(VACIA);
    aplicar(valor);
  };

  /** Guarda la parametrización y vuelve al periodo inicial que quede configurado. */
  const guardarVisor = async (parametros: VisorContableParametros) => {
    await visor.guardar(parametros);
    setAnio(null);
    setMes(null);
    setPage(1);
  };

  return {
    visor: visor.config, errorVisor: visor.error, guardarVisor,
    vista, cambiarVista: alFiltrar(setVista),
    anio, cambiarAnio: alFiltrar(setAnio),
    mes, cambiarMes: alFiltrar(setMes),
    texto, setTexto,
    buscar: () => { setPage(1); setQ(texto.trim()); },
    periodo,
    pagina, page, setPage,
    totalPaginas: Math.max(1, Math.ceil(pagina.total / pagina.limit)),
    loading, error, cargar,
    seleccionado, setSeleccionado,
  };
}

export type EstadoAsientos = ReturnType<typeof useAsientosContables>;

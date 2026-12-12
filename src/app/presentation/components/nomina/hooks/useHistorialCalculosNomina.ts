import { useEffect, useRef, useState } from 'react';
import { toast } from 'react-toastify';
import {
  listarCalculosNomina,
  obtenerCalculoNomina,
  type ResultadoCalculoNomina,
} from '@/app/services/nominaService';
import { useEventoRealtime } from '@/app/realtime/useEventoRealtime';

/**
 * Estado, efectos y acciones de HistorialCalculosNomina.
 * @returns Registros del historial, filtro por periodo, detalle abierto y acciones de consulta.
 */
export function useHistorialCalculosNomina() {
  const [loading, setLoading] = useState(true);
  const [lista, setLista] = useState<ResultadoCalculoNomina[]>([]);
  const [filtroPeriodo, setFiltroPeriodo] = useState('');
  const [detalle, setDetalle] = useState<ResultadoCalculoNomina | null>(null);
  // Periodo de la última búsqueda ejecutada: la recarga en vivo no usa lo que se esté escribiendo.
  const periodoAplicadoRef = useRef('');

  const consultar = async (periodo: string) =>
    listarCalculosNomina({ periodoLiquidacion: periodo || undefined });

  const cargar = async () => {
    setLoading(true);
    periodoAplicadoRef.current = filtroPeriodo;
    try {
      setLista(await consultar(filtroPeriodo));
    } catch (e: unknown) {
      toast.error((e as { message?: string } | null)?.message || 'No se pudo cargar el historial');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void cargar();
    // Solo al montar: cargar cambia en cada render y reenviaría la petición.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Cálculos guardados desde otra sesión: la tabla se actualiza sin indicador de carga.
  useEventoRealtime('nomina', ({ scopes }) => {
    if (scopes && !scopes.includes('calculos')) return;
    const periodo = periodoAplicadoRef.current;
    consultar(periodo)
      .then((data) => { if (periodo === periodoAplicadoRef.current) setLista(data); })
      .catch(() => { /* se conserva la tabla visible */ });
  });

  const verDetalle = async (id: string) => {
    try {
      const data = await obtenerCalculoNomina(id);
      setDetalle(data);
    } catch (e: unknown) {
      toast.error((e as { message?: string } | null)?.message || 'No se pudo cargar el detalle');
    }
  };

  return { loading, lista, filtroPeriodo, setFiltroPeriodo, detalle, cargar, verDetalle };
}

// Catálogo de dominios registrados: carga, búsqueda y selección.
import { useEffect, useState } from 'react';
import { listarDominios, type Dominio } from '@/app/services/contenedorParametrizacionService';
import { dominioId } from '../dominios/dominioFormulario';

/**
 * @param value Id del dominio seleccionado (siempre visible aunque no coincida con la búsqueda).
 * @param onSelect Recibe el dominio elegido.
 * @param revision Fuerza una nueva carga al cambiar.
 */
export function useDominiosRegistrados(value: string, onSelect: (dominio: Dominio) => void, revision: number) {
  const [items, setItems] = useState<Dominio[]>([]);
  const [busqueda, setBusqueda] = useState('');
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');
  const [recarga, setRecarga] = useState(0);
  useEffect(() => {
    let activo = true;
    setCargando(true); setError('');
    listarDominios().then((response) => {
      if (!activo) return;
      if (!response.success || !Array.isArray(response.data)) throw new Error('No se pudo cargar el catálogo de dominios.');
      setItems(response.data.filter((item) => dominioId(item)));
    }).catch((err) => { if (activo) { setItems([]); setError(err.message || 'No se pudieron cargar los dominios.'); } })
      .finally(() => { if (activo) setCargando(false); });
    return () => { activo = false; };
  }, [revision, recarga]);

  const consulta = busqueda.trim().toLowerCase();
  const filtrados = items.filter((item) => dominioId(item) === value || `${item.etiquetas} ${item.dominio} ${item.proovedor || ''}`.toLowerCase().includes(consulta));

  /** Vuelve a consultar el catálogo. */
  const recargar = () => setRecarga((actual) => actual + 1);

  /** Notifica el dominio correspondiente al id elegido. */
  const elegir = (id: string) => {
    const item = items.find((row) => dominioId(row) === id);
    if (item) onSelect(item);
  };

  return { items, filtrados, busqueda, setBusqueda, cargando, error, recargar, elegir };
}

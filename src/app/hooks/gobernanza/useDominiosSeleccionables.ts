/** Carga los dominios que el usuario puede relacionar con una regla. */
import { useEffect, useState } from 'react';
import type { DominioSeleccionable } from '@/app/services/gobernanza/formulario/dominiosRegla';
import { listarDominiosDeRegla } from '@/app/services/reglasDominiosService';

export function useDominiosSeleccionables() {
  const [dominios, setDominios] = useState<DominioSeleccionable[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let activo = true;
    listarDominiosDeRegla()
      .then((filas) => { if (activo) setDominios(filas); })
      .catch((fallo) => { if (activo) setError(fallo instanceof Error ? fallo.message : 'No se pudieron cargar los dominios.'); })
      .finally(() => { if (activo) setCargando(false); });
    return () => { activo = false; };
  }, []);

  return { dominios, cargando, error };
}

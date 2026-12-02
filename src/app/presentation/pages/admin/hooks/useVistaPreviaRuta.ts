import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { previewRoute } from '@/app/services/routesService';

export function useVistaPreviaRuta() {
  const [search] = useSearchParams();
  const id = search.get('rutaId') || '';
  const [path, setPath] = useState('');
  const [error, setError] = useState('');
  useEffect(() => {
    let active = true;
    setPath(''); setError('');
    if (!id) { setError('Selecciona una ruta desde Gestión de Rutas.'); return; }
    previewRoute(id).then((response) => {
      if (!active) return;
      const destination = response.data?.path;
      if (!response.success || !destination?.startsWith('/') || destination.startsWith('//')
        || /[\\\s]/.test(destination) || destination.split('?')[0] === window.location.pathname) {
        throw new Error('No se pudo resolver un destino válido para esta ruta.');
      }
      setPath(destination);
    }).catch((err) => { if (active) setError(err.message || 'No autorizado para visualizar esta ruta.'); });
    return () => { active = false; };
  }, [id]);
  return { path, error };
}

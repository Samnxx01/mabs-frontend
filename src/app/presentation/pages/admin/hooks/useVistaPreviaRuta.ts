import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { previewRoute } from '@/app/services/routesService';
import { useAjustarAlCambiar } from './useAjustarAlCambiar';

export function useVistaPreviaRuta() {
  const [search] = useSearchParams();
  const id = search.get('rutaId') || '';
  const [path, setPath] = useState('');
  const [error, setError] = useState('');
  // Cada ruta nueva reinicia el resultado durante el render (sin cascada desde el efecto).
  useAjustarAlCambiar([id], () => {
    setPath('');
    setError(id ? '' : 'Selecciona una ruta desde Gestión de Rutas.');
  }, { incluirMontaje: true });
  useEffect(() => {
    let active = true;
    if (!id) return;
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

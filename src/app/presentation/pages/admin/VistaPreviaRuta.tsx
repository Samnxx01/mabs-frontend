import { Navigate } from 'react-router-dom';
import { useVistaPreviaRuta } from './hooks/useVistaPreviaRuta';

export default function VistaPreviaRuta() {
  const { path, error } = useVistaPreviaRuta();
  return path ? <Navigate to={path} replace /> : <p className="p-6" role="status">{error || 'Cargando vista previa...'}</p>;
}

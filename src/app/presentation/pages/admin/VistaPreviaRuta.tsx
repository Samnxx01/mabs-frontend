import Precarga from '@/app/presentation/components/common/Precarga';
import { Navigate } from 'react-router-dom';
import { useVistaPreviaRuta } from './hooks/useVistaPreviaRuta';

export default function VistaPreviaRuta() {
  const { path, error } = useVistaPreviaRuta();
  if (path) return <Navigate to={path} replace />;
  return error ? <p className="p-6" role="alert">{error}</p> : <Precarga mensaje="Cargando vista previa" />;
}

/** Reglas de aprobación por monto. Vista propia registrable con `component: 'ConfigDevolucionReglasAprobacion'`. */
import { CatalogoDevolucionContenedor } from '@/app/presentation/components/compras/CatalogoDevolucionContenedor';

export default function ConfigDevolucionReglasAprobacion(): React.ReactElement {
  return <CatalogoDevolucionContenedor recurso="reglas-aprobacion" />;
}

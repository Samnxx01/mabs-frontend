/** Transiciones permitidas entre estados. Vista propia registrable con `component: 'ConfigDevolucionTransiciones'`. */
import { CatalogoDevolucionContenedor } from '@/app/presentation/components/compras/CatalogoDevolucionContenedor';

export default function ConfigDevolucionTransiciones(): React.ReactElement {
  return <CatalogoDevolucionContenedor recurso="transiciones" />;
}

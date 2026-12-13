import type { EstadoAsientos } from '@/app/hooks/contabilidad/useAsientosContables';
import { useVisorContableModal } from '@/app/hooks/contabilidad/useVisorContableModal';
import VisorContableConfigVista from '@/app/presentation/pages/admin/components/asientos/VisorContableConfigVista';
/** Composición del modal existente: la vista solo recibe el borrador y los adaptadores del hook. */
export default function VisorContableConfigContainer({ estado }: { estado: EstadoAsientos }) {
  const modal = useVisorContableModal(estado.visor, estado.guardarVisor);
  return <VisorContableConfigVista modal={modal} />;
}

import ModuleHelpButton from '@/app/presentation/components/common/ModuleHelpButton';
import { AYUDAS_VENTA_MANUAL, type ModuloVentaManual } from './ayudasVentaManual';

/** Botón de ayuda de un módulo de la factura manual; el texto del flujo vive en `ayudasVentaManual`. */
export default function AyudaVentaManual({ modulo }: { modulo: ModuloVentaManual }) {
  const ayuda = AYUDAS_VENTA_MANUAL[modulo];
  return <ModuleHelpButton compact id={`btn-ayuda-venta-manual-${modulo}`} title={ayuda.title} description={ayuda.description} details={ayuda.details} />;
}

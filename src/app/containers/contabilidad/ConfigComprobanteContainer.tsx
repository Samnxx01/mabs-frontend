import { useConfigComprobantePantalla } from '@/app/hooks/contabilidad/useConfigComprobantePantalla';
import ConfigComprobanteVista from '@/app/presentation/pages/admin/components/ConfigComprobanteVista';
import type { ConfigComprobanteProps } from '@/app/services/contabilidad/comprobantePantallaTipos';

/** Conecta aplicación y presentación; la vista no invoca hooks ni conoce HTTP. */
export default function ConfigComprobanteContainer(props: ConfigComprobanteProps) {
  const modelo = useConfigComprobantePantalla();
  return <ConfigComprobanteVista {...props} modelo={modelo} />;
}

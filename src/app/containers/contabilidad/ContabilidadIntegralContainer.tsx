import { useContabilidadIntegral } from '@/app/hooks/contabilidad/useContabilidadIntegral';
import ContabilidadIntegralVista from '@/app/presentation/components/contabilidad/ContabilidadIntegralVista';

/** Contenedor de aplicación: conecta el hook con una vista pura, sin lógica de negocio propia. */
export default function ContabilidadIntegralContainer() {
  const modelo = useContabilidadIntegral();
  return <ContabilidadIntegralVista modelo={modelo} />;
}

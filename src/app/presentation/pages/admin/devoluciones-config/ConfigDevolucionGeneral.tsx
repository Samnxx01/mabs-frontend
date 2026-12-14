/** Configuración general, semilla y validación del flujo. Vista propia registrable con `component: 'ConfigDevolucionGeneral'`. */
import { useConfigGeneralDevolucion } from '@/app/hooks/compras/useCatalogosDevolucion';
import { useComprasRealtime } from '@/app/hooks/compras/useComprasRealtime';
import { ConfigGeneralDevolucionView } from '@/app/presentation/components/compras/ConfigGeneralDevolucionView';

export default function ConfigDevolucionGeneral(): React.ReactElement {
  useComprasRealtime();
  const g = useConfigGeneralDevolucion();
  return (
    <ConfigGeneralDevolucionView
      config={g.config} cargando={g.cargando} guardando={g.guardando} error={(g.error ?? g.errorCarga)?.message} mensaje={g.mensaje}
      validacion={g.validacion} onGuardar={g.guardar} onSembrar={() => void g.sembrar()} onValidar={() => void g.validar()} onNormalizarOrden={() => void g.normalizarOrden()}
    />
  );
}

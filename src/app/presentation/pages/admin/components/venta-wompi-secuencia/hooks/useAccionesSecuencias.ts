import { toast } from 'react-toastify';
import billingSecuencialService from '@/app/services/billingSecuencialService';
import { proximoTrasRecalculo } from '@/app/services/billing/proximoConsecutivo';
import { reconectarSocket } from '@/app/socket/socketService';
import { validarCodigoRespuestaApi, normalizarTipoLimite, clampSequenceDigits } from '../../hooks/ventaWompiSecuenciaModalTipos';
import type { VentaWompiSecuenciaModalEstado } from '@/app/presentation/pages/admin/components/hooks/useVentaWompiSecuenciaModal';

type Params = Pick<VentaWompiSecuenciaModalEstado, 'realtimeConnected' | 'codigoSeleccionadoFormulario' | 'etiquetaSeleccionada' | 'loadConfig' | 'setLoading' | 'setResetConfirmOpen' | 'setConfig'>;

/** Acciones propias del diálogo de secuencias: recálculo, aviso de tiempo real y edición del tipo. */
export function useAccionesSecuencias({ realtimeConnected, codigoSeleccionadoFormulario, etiquetaSeleccionada, loadConfig, setLoading, setResetConfirmOpen, setConfig }: Params) {
  /** Informa el estado de la conexión en tiempo real e intenta reconectar si está caída. */
  const avisarTiempoReal = (): void => {
    if (!realtimeConnected) reconectarSocket();
    toast.info(realtimeConnected ? 'Visualización en tiempo real activa.' : 'Conexión en tiempo real inactiva. Intentando reconectar...');
  };

  /** Sincroniza el contador del tipo elegido con sus emisiones y vuelve a leer la configuración. */
  const recalcular = async (): Promise<void> => {
    const codigo = codigoSeleccionadoFormulario;
    if (!codigo) {
      toast.error('Selecciona un tipo de referencia antes de recalcular.');
      return;
    }
    setLoading(true);
    try {
      const recalculado = await billingSecuencialService.recalcularTipoConfig(codigo);
      validarCodigoRespuestaApi(recalculado, codigo, 'El recálculo');
      await loadConfig(codigo);
      const proximoRecalc = proximoTrasRecalculo(recalculado);
      toast.success(
        `${etiquetaSeleccionada} (${codigo}) recalculado: próximo=${proximoRecalc}.`,
      );
    } catch (error) {
      console.error('Error recalculando secuencia:', error);
      toast.error(
        error instanceof Error
          ? error.message.replace(/^\[\d+\]\s*/, '')
          : 'No se pudo recalcular la secuencia.',
      );
    } finally {
      setLoading(false);
    }
  };

  /** Abre la confirmación de reseteo solo si hay un tipo seleccionado. */
  const pedirReset = (): void => {
    if (!codigoSeleccionadoFormulario) {
      toast.error('Selecciona un tipo de referencia antes de resetear.');
      return;
    }
    setResetConfirmOpen(true);
  };

  return {
    avisarTiempoReal,
    recalcular,
    pedirReset,
    cambiarNombre: (nombre: string) => setConfig((p) => ({ ...p, nombre })),
    cambiarDescripcion: (descripcion: string) => setConfig((p) => ({ ...p, descripcion })),
    cambiarDigitos: (valor: string) => setConfig((p) => ({ ...p, padding: clampSequenceDigits(valor) })),
    cambiarTipoLimite: (valor: string) => setConfig((p) => ({ ...p, tipoLimiteRegistros: normalizarTipoLimite(valor) })),
    cambiarMaximo: (valor: string) => setConfig((p) => ({ ...p, maxRegistrosSecuencia: Math.max(1, Number(valor) || 1) })),
    alternarSincronizacion: () => setConfig((p) => ({ ...p, sincronizacionAutomatica: p.sincronizacionAutomatica === false })),
  };
}

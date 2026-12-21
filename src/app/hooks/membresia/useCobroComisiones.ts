/**
 * @module
 * Cobro de las comisiones propias en el perfil. Se consulta al montar y cuando cambian las comisiones (tiempo real),
 * y avisa cuando un cobro en revisión se paga o se rechaza.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { toast } from 'react-toastify';
import { cobroResuelto } from '@/app/application/membresia/cobroComisiones';
import { useComisionesRealtime } from '@/app/realtime/useComisionesRealtime';
import { consultarCobroComisiones, solicitarCobroComisiones, type ResumenCobro } from '@/app/services/cobroComisionesService';
import { dinero } from '@/app/utils/formatoComisionesRed';

export function useCobroComisiones() {
  const [resumen, setResumen] = useState<ResumenCobro | null>(null);
  const [solicitando, setSolicitando] = useState(false);
  const anterior = useRef<ResumenCobro | null>(null);
  const solicitud = useRef(0);

  const recargar = useCallback(async () => {
    const actual = ++solicitud.current;
    try {
      const nuevo = await consultarCobroComisiones();
      if (actual !== solicitud.current) return;
      const resuelto = cobroResuelto(anterior.current, nuevo);
      if (resuelto?.estado === 'PAGADO') toast.success(`Te pagamos tus comisiones: ${dinero(resuelto.monto)}.`);
      if (resuelto?.estado === 'RECHAZADO') toast.warning(`Tu cobro de comisiones fue rechazado: ${resuelto.motivoRechazo || 'sin motivo'}.`);
      anterior.current = nuevo;
      setResumen(nuevo);
    } catch { /* sin este dato la pestaña de membresía sigue funcionando; el siguiente aviso vuelve a consultar */ }
  }, []);

  useEffect(() => { void recargar(); return () => { solicitud.current++; }; }, [recargar]);
  useComisionesRealtime(recargar);

  const solicitar = async () => {
    if (solicitando) return;
    setSolicitando(true);
    try {
      const { monto } = await solicitarCobroComisiones();
      toast.success(`Solicitaste el cobro de ${dinero(monto)}. Te avisaremos cuando se pague.`);
    } catch (error) { toast.error(error instanceof Error ? error.message : 'No se pudo solicitar el cobro.'); }
    // También tras un error: el monto o la configuración pudieron cambiar.
    finally { await recargar(); setSolicitando(false); }
  };

  return { resumen, solicitando, solicitar };
}

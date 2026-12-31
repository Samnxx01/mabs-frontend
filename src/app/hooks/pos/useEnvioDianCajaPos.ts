/**
 * Modo de envío a la DIAN del tiquete POS de la caja del turno (MANUAL por defecto, AUTOMATICO opcional). Cambiarlo
 * abre un diálogo donde un supervisor facultado por la política elige su nombre y digita su PIN personal; el servidor
 * lo verifica y lo audita. La emisión nunca pide PIN. Descarta la lista de supervisores si se cierra antes de llegar.
 * EN: Per-register DIAN sending mode with a supervisor PIN to change it.
 */
import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';
import { posService, type ModoEnvioDianPos, type PosCaja } from '@/app/services/posService';
import type { SupervisorCajaPos } from '@/app/services/pos/supervisorPos';
import { extractApiErrorMessage } from '@/app/utils/apiErrorMessage';

interface DialogoEnvio {
  modo: ModoEnvioDianPos;
  supervisores: SupervisorCajaPos[];
  cargando: boolean;
  errorSupervisores: string;
  supervisorId: string;
  pin: string;
}

/**
 * @param caja Caja del turno abierto (null sin turno).
 * @param alCambiar Recarga las cajas tras guardar.
 */
export function useEnvioDianCajaPos(caja: PosCaja | null, alCambiar: () => void) {
  const actual: ModoEnvioDianPos = caja?.envioDian === 'AUTOMATICO' ? 'AUTOMATICO' : 'MANUAL';
  const [dialogo, setDialogo] = useState<DialogoEnvio | null>(null);
  const [guardando, setGuardando] = useState(false);
  const abierto = dialogo !== null;
  const cajaId = caja?._id ?? '';

  // Al abrir se piden los supervisores de la caja; la respuesta se descarta si el diálogo se cerró antes.
  useEffect(() => {
    if (!abierto || !cajaId) return undefined;
    let vigente = true;
    posService.supervisoresCaja(cajaId)
      .then((supervisores) => { if (vigente) setDialogo((d) => (d ? { ...d, supervisores, cargando: false } : d)); })
      .catch((e: unknown) => { if (vigente) setDialogo((d) => (d ? { ...d, cargando: false, errorSupervisores: extractApiErrorMessage(e) } : d)); });
    return () => { vigente = false; };
  }, [abierto, cajaId]);

  const abrir = useCallback(() => {
    setDialogo({ modo: actual === 'MANUAL' ? 'AUTOMATICO' : 'MANUAL', supervisores: [], cargando: true, errorSupervisores: '', supervisorId: '', pin: '' });
  }, [actual]);
  const cerrar = useCallback(() => { if (!guardando) setDialogo(null); }, [guardando]);
  const cambiar = useCallback((campo: 'modo' | 'supervisorId' | 'pin', valor: string) => {
    const limpio = campo === 'pin' ? valor.replace(/\D/g, '').slice(0, 8) : valor;
    setDialogo((d) => (d ? { ...d, [campo]: limpio } : d));
  }, []);

  const listo = Boolean(dialogo && dialogo.modo !== actual && dialogo.supervisorId && /^\d{4,8}$/.test(dialogo.pin));
  const guardar = useCallback(async () => {
    if (!dialogo || !cajaId || !listo || guardando) return;
    setGuardando(true);
    try {
      const r = await posService.cambiarEnvioDian(cajaId, { modo: dialogo.modo, supervisor: { usuarioId: dialogo.supervisorId, pin: dialogo.pin } });
      toast.success(r.envioDian === 'AUTOMATICO' ? 'Envío a la DIAN automático: cada tiquete se envía al emitir.' : 'Envío a la DIAN manual: los tiquetes se envían con «Enviar a la DIAN».');
      setDialogo(null);
      alCambiar();
    } catch (e) {
      // El PIN se borra tras un rechazo; el supervisor elegido se conserva.
      setDialogo((d) => (d ? { ...d, pin: '' } : d));
      toast.error(extractApiErrorMessage(e));
    } finally {
      setGuardando(false);
    }
  }, [dialogo, cajaId, listo, guardando, alCambiar]);

  return { actual, dialogo, guardando, listo, abrir, cerrar, cambiar, guardar };
}

export type EnvioDianCajaPos = ReturnType<typeof useEnvioDianCajaPos>;

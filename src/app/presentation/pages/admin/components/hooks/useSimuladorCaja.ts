import React from 'react';
import { toast } from 'sonner';
import servicio, { type ResultadoSimulacion } from '@/app/services/cajasParametrizacionService';
import { mensajeError } from '../cajas/cajasUtils';

const VACIO = { cajaId: '', operacion: '', usuarioId: '', rol: '', monto: '', diferencia: '', motivo: '' };

/** Prueba qué política aplica y qué diría de una operación, sin escribir nada. */
export function useSimuladorCaja() {
  const [form, setForm] = React.useState(VACIO);
  const [resultado, setResultado] = React.useState<ResultadoSimulacion | null>(null);
  const [consultando, setConsultando] = React.useState(false);

  const cambiar = (cambios: Partial<typeof VACIO>) => { setResultado(null); setForm((p) => ({ ...p, ...cambios })); };

  const simular = async () => {
    setConsultando(true);
    try {
      setResultado(await servicio.simular({
        cajaId: form.cajaId,
        operacion: form.operacion,
        usuarioId: form.usuarioId || undefined,
        rol: form.rol || undefined,
        datos: {
          ...(form.monto ? { monto: Number(form.monto) } : {}),
          ...(form.diferencia ? { diferencia: Number(form.diferencia) } : {}),
          motivo: form.motivo,
          observacion: form.motivo,
        },
      }));
    } catch (err) {
      toast.error(mensajeError(err, 'No se pudo simular.'));
    } finally {
      setConsultando(false);
    }
  };

  return { form, cambiar, resultado, simular, consultando, completo: Boolean(form.cajaId && form.operacion) };
}

import { useState } from 'react';
import { toast } from 'react-toastify';
import { ajustarVigenciaRenovacion } from '@/app/services/admin/renovacionesClientesService';
import { useCatalogoTipoPago } from '@/app/hooks/membresia/useCatalogoTipoPago';

const VACIO = { modo: 'FECHA' as 'FECHA' | 'TIPO', fecha: '', tipo: '', desde: 'PAGO' as 'PAGO' | 'HOY', motivo: '' };

/** Formulario del ajuste de vigencia de una renovación. El servidor valida el permiso y calcula la fecha final. */
export function useAjusteVigencia(referencia: string, activa: boolean, onAjustada: () => void) {
  const [abierto, setAbierto] = useState(false);
  const [form, setForm] = useState(VACIO);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState('');

  const catalogo = useCatalogoTipoPago(abierto);

  const completo = form.motivo.trim().length >= 5 && Boolean(form.modo === 'FECHA' ? form.fecha : form.tipo);
  const guardar = async () => {
    setGuardando(true);
    setError('');
    try {
      const base = { referencia, motivo: form.motivo.trim() };
      // La hora escrita es de Colombia (UTC-5), sin importar la zona del equipo.
      const respuesta = await ajustarVigenciaRenovacion(form.modo === 'FECHA'
        ? { ...base, fechaVencimiento: `${form.fecha}:00-05:00` }
        : { ...base, tipoPagoCodigo: form.tipo, desde: form.desde });
      if (respuesta.activa) toast.success('Vigencia ajustada: la membresía quedó activa.');
      else toast.warning('Vigencia ajustada, pero la fecha ya pasó: la membresía sigue vencida.');
      setAbierto(false);
      onAjustada();
    } catch (causa) {
      setError(causa instanceof Error ? causa.message : 'No se pudo ajustar la vigencia.');
    } finally {
      setGuardando(false);
    }
  };

  return {
    ...form, abierto, catalogo, guardando, error, completo, guardar,
    cambiar: (parcial: Partial<typeof VACIO>) => setForm(f => ({ ...f, ...parcial })),
    abrir: (valor: boolean) => { if (guardando) return; setAbierto(valor); // Vencida: el periodo cuenta desde hoy para que pueda quedar activa.
      if (valor) { setForm({ ...VACIO, desde: activa ? 'PAGO' : 'HOY' }); setError(''); } },
  };
}

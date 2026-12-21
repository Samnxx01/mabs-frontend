import { useCallback, useEffect, useRef, useState } from 'react';
import { toast } from 'react-toastify';
import { confirmarPagoCobro, consultarCobrosRecibidos, guardarParametroCobro, rechazarCobro,
  type EstadoCobro, type ListaCobros } from '@/app/services/cobroComisionesService';

const mensaje = (error: unknown, respaldo: string) => (error instanceof Error ? error.message : respaldo);

/** Administración de los cobros de comisiones: monto mínimo, solicitudes y su confirmación o rechazo. */
export function useCobrosRecibidos(open: boolean) {
  const [estado, setEstado] = useState<EstadoCobro>('SOLICITADO');
  const [pagina, setPagina] = useState(1);
  const [lista, setLista] = useState<ListaCobros | null>(null);
  const [error, setError] = useState('');
  const [ocupado, setOcupado] = useState(false);
  const [parametro, setParametro] = useState({ activo: false, montoMinimo: '' });
  const solicitud = useRef(0);

  const cargar = useCallback(async (conParametro = false) => {
    const actual = ++solicitud.current;
    try {
      const data = await consultarCobrosRecibidos(estado, pagina);
      if (actual !== solicitud.current) return;
      setLista(data); setError('');
      // El formulario solo se llena al abrir: recargar la lista no borra lo que se esté escribiendo.
      if (conParametro) setParametro({ activo: data.parametro?.activo ?? false, montoMinimo: data.parametro ? String(data.parametro.montoMinimo) : '' });
    } catch (err) { if (actual === solicitud.current) { setLista(null); setError(mensaje(err, 'No se pudieron cargar los cobros.')); } }
  }, [estado, pagina]);

  const abiertoAntes = useRef(false);
  useEffect(() => {
    if (!open) { setLista(null); setError(''); abiertoAntes.current = false; return; }
    void cargar(!abiertoAntes.current);
    abiertoAntes.current = true;
    return () => { solicitud.current++; };
  }, [open, cargar]);

  const ejecutar = async (accion: () => Promise<unknown>, exito: string): Promise<boolean> => {
    if (ocupado) return false;
    setOcupado(true);
    try { await accion(); toast.success(exito); return true; }
    catch (err) { toast.error(mensaje(err, 'No se pudo completar la operación.')); return false; }
    finally { await cargar(); setOcupado(false); }
  };

  return {
    lista, error, ocupado, estado, parametro, setParametro, irAPagina: setPagina,
    cambiarEstado: (nuevo: EstadoCobro) => { setEstado(nuevo); setPagina(1); },
    guardar: () => ejecutar(() => guardarParametroCobro({ activo: parametro.activo, montoMinimo: Number(parametro.montoMinimo) }), 'Configuración de cobro guardada.'),
    pagar: (id: string, referencia: string) => ejecutar(() => confirmarPagoCobro(id, referencia), 'Pago confirmado. Las comisiones quedaron pagadas.'),
    rechazar: (id: string, motivo: string) => ejecutar(() => rechazarCobro(id, motivo), 'Cobro rechazado. Las comisiones vuelven a estar disponibles.'),
  };
}

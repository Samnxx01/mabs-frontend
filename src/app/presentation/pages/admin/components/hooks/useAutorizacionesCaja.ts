import React from 'react';
import { toast } from 'sonner';
import servicio, { type AutorizacionCaja, type NuevaAutorizacionCaja } from '@/app/services/cajasParametrizacionService';
import { useInventarioRealtime } from '@/app/hooks/inventario/useInventarioRealtime';
import { mensajeError } from '../cajas/cajasUtils';

const VACIA: NuevaAutorizacionCaja = { operacion: '', cajaId: '', cajeroId: '', montoMaximo: null, motivo: '' };

/** Concesión y consulta de autorizaciones de supervisor. */
export function useAutorizacionesCaja() {
  const [lista, setLista] = React.useState<AutorizacionCaja[]>([]);
  const [form, setForm] = React.useState<NuevaAutorizacionCaja>(VACIA);
  const [guardando, setGuardando] = React.useState(false);

  const cargar = React.useCallback((): Promise<void> => servicio.autorizaciones()
    .then((autorizaciones) => { setLista(autorizaciones); })
    .catch((err) => {
      toast.error(mensajeError(err, 'No se pudieron cargar las autorizaciones.'));
    }), []);

  React.useEffect(() => { void cargar(); }, [cargar]);
  useInventarioRealtime((evento) => { if (evento?.scopes?.includes('cajas')) return cargar(); });

  const cambiar = (cambios: Partial<NuevaAutorizacionCaja>) => setForm((p) => ({ ...p, ...cambios }));

  const conceder = async () => {
    setGuardando(true);
    try {
      await servicio.autorizar(form);
      toast.success('Autorización concedida.');
      setForm(VACIA);
      await cargar();
    } catch (err) {
      toast.error(mensajeError(err, 'No se pudo autorizar.'));
    } finally {
      setGuardando(false);
    }
  };

  const completa = Boolean(form.operacion && form.cajaId && form.cajeroId && form.motivo.trim());

  return { lista, form, cambiar, conceder, guardando, completa };
}

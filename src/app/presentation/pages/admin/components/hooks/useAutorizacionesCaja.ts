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

  const cargar = React.useCallback(async () => {
    try {
      setLista(await servicio.autorizaciones());
    } catch (err) {
      toast.error(mensajeError(err, 'No se pudieron cargar las autorizaciones.'));
    }
  }, []);

  // eslint-disable-next-line react-hooks/set-state-in-effect -- carga asíncrona compartida con acciones y tiempo real: marca la carga al iniciar y escribe el resultado al resolver; el efecto solo dispara la petición (reescribirlo cambiaría cuándo se pide)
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

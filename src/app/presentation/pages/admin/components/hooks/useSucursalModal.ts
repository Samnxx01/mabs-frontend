import React from 'react';
import { toast } from 'sonner';
import servicio, { type ContenidoSucursal, type Sucursal } from '@/app/services/sucursalesService';
import { mensajeError } from '../cajas/cajasUtils';
import { borradorSucursal } from '../sucursales/sucursalUtils';

/** Borrador de una sucursal (nueva o siguiente versión). La validación definitiva la hace el backend. */
export function useSucursalModal(sucursal: Sucursal | null, alGuardar: () => Promise<void>) {
  const [codigo, setCodigo] = React.useState(sucursal?.codigo ?? '');
  const [borrador, setBorrador] = React.useState<ContenidoSucursal>(() => borradorSucursal(sucursal));
  const [guardando, setGuardando] = React.useState(false);
  const [error, setError] = React.useState('');

  const cambiar = (cambios: Partial<ContenidoSucursal>) => setBorrador((p) => ({ ...p, ...cambios }));

  const guardar = async () => {
    setGuardando(true);
    setError('');
    try {
      if (sucursal) await servicio.versionar(sucursal.codigo, sucursal.version, borrador);
      else await servicio.crear(codigo, borrador);
      toast.success('Sucursal guardada.');
      await alGuardar();
    } catch (err) {
      setError(mensajeError(err, 'No se pudo guardar la sucursal.'));
    } finally {
      setGuardando(false);
    }
  };

  const incompleto = !codigo.trim() || !borrador.nombre.trim() || !borrador.motivoCambio.trim();

  return { codigo, setCodigo, borrador, cambiar, guardar, guardando, error, incompleto };
}

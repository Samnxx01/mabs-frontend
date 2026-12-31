import React from 'react';
import { toast } from 'sonner';
import servicio, { type ContenidoSucursal, type DepartamentoUbicacion, type Sucursal } from '@/app/services/sucursalesService';
import { mensajeError } from '../cajas/cajasUtils';
import { borradorSucursal, cambioDepartamento } from '../sucursales/sucursalUtils';

/** Borrador de una sucursal (nueva o siguiente versión). La validación definitiva la hace el backend. */
export function useSucursalModal(sucursal: Sucursal | null, alGuardar: () => Promise<void>) {
  const [codigo, setCodigo] = React.useState(sucursal?.codigo ?? '');
  const [borrador, setBorrador] = React.useState<ContenidoSucursal>(() => borradorSucursal(sucursal));
  const [guardando, setGuardando] = React.useState(false);
  const [error, setError] = React.useState('');

  const [ubicaciones, setUbicaciones] = React.useState<DepartamentoUbicacion[]>([]);
  const [estadoUbicaciones, setEstadoUbicaciones] = React.useState<'cargando' | 'listo' | 'error'>('cargando');

  const cambiar = (cambios: Partial<ContenidoSucursal>) => setBorrador((p) => ({ ...p, ...cambios }));

  // Catálogo geográfico parametrizado: se pide una vez al abrir; se descarta si el modal se cierra antes.
  React.useEffect(() => {
    let vigente = true;
    servicio.ubicaciones()
      .then((lista) => { if (vigente) { setUbicaciones(lista); setEstadoUbicaciones('listo'); } })
      .catch(() => { if (vigente) setEstadoUbicaciones('error'); });
    return () => { vigente = false; };
  }, []);

  /** Elegir departamento limpia la ciudad si no pertenece a él. */
  const elegirDepartamento = (departamento: string) =>
    setBorrador((p) => ({ ...p, ...cambioDepartamento(ubicaciones, departamento, p.ciudad) }));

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

  return { codigo, setCodigo, borrador, cambiar, guardar, guardando, error, incompleto, ubicaciones, estadoUbicaciones, elegirDepartamento };
}

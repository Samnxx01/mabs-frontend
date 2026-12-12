import React from 'react';
import { toast } from 'sonner';
import servicio, { type PanelSucursales, type PuntoVentaSucursal, type Sucursal } from '@/app/services/sucursalesService';
import { useInventarioRealtime } from '@/app/hooks/inventario/useInventarioRealtime';
import { mensajeError } from '../cajas/cajasUtils';
import { SIN_SUCURSAL } from '../sucursales/sucursalUtils';

/** Cambio pendiente de motivo: activar/desactivar una sucursal o mover un punto de venta. */
export type CambioSucursal =
  | { tipo: 'estado'; sucursal: Sucursal }
  | { tipo: 'asignacion'; caja: PuntoVentaSucursal; sucursalCodigo: string | null };

/** Datos y acciones de la pestaña de sucursales. `alCambiar` refresca las opciones de alcance. */
export function useSucursales(alCambiar: () => Promise<void>) {
  const [datos, setDatos] = React.useState<PanelSucursales>({ sucursales: [], bodegas: [], puntosVenta: [] });
  const [cargando, setCargando] = React.useState(true);
  const [error, setError] = React.useState('');
  /** undefined = modal cerrado; null = sucursal nueva. */
  const [edicion, setEdicion] = React.useState<Sucursal | null | undefined>(undefined);
  const [historial, setHistorial] = React.useState<Sucursal[] | null>(null);
  const [cambio, setCambio] = React.useState<CambioSucursal | null>(null);
  const [motivo, setMotivo] = React.useState('');
  const [guardando, setGuardando] = React.useState(false);

  const cargar = React.useCallback(async () => {
    try {
      setDatos(await servicio.panel());
      setError('');
    } catch (err) {
      setError(mensajeError(err, 'No se pudieron cargar las sucursales.'));
    } finally {
      setCargando(false);
    }
  }, []);

  // eslint-disable-next-line react-hooks/set-state-in-effect -- carga asíncrona compartida con acciones y tiempo real: marca la carga al iniciar y escribe el resultado al resolver; el efecto solo dispara la petición (reescribirlo cambiaría cuándo se pide)
  React.useEffect(() => { void cargar(); }, [cargar]);
  useInventarioRealtime((evento) => { if (evento?.scopes?.includes('cajas')) return cargar(); });

  const refrescar = async () => { await Promise.all([cargar(), alCambiar()]); };

  const alGuardar = async () => { setEdicion(undefined); await refrescar(); };

  const verHistorial = async (sucursal: Sucursal) => {
    try {
      setHistorial(await servicio.historial(sucursal.codigo));
    } catch (err) {
      toast.error(mensajeError(err, 'No se pudo cargar el historial.'));
    }
  };

  const pedirCambio = (nuevo: CambioSucursal) => { setMotivo(''); setCambio(nuevo); };

  const pedirAsignacion = (caja: PuntoVentaSucursal, valor: string) => {
    const sucursalCodigo = valor === SIN_SUCURSAL ? null : valor;
    if (sucursalCodigo !== caja.sucursalCodigo) pedirCambio({ tipo: 'asignacion', caja, sucursalCodigo });
  };

  const confirmarCambio = async () => {
    if (!cambio) return;
    setGuardando(true);
    try {
      if (cambio.tipo === 'estado') {
        const { codigo, version, estado } = cambio.sucursal;
        await servicio.cambiarEstado(codigo, version, estado === 'ACTIVO' ? 'INACTIVO' : 'ACTIVO', motivo);
      } else {
        await servicio.asignarPuntoVenta(cambio.caja.id, cambio.sucursalCodigo, motivo);
      }
      toast.success('Cambio guardado.');
      setCambio(null);
      await refrescar();
    } catch (err) {
      toast.error(mensajeError(err, 'No se pudo guardar el cambio.'));
    } finally {
      setGuardando(false);
    }
  };

  return {
    ...datos, cargando, error, edicion, setEdicion, alGuardar, historial, setHistorial, verHistorial,
    cambio, setCambio, motivo, setMotivo, guardando, pedirCambio, pedirAsignacion, confirmarCambio,
  };
}

export type EstadoSucursales = ReturnType<typeof useSucursales>;

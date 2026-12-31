import React from 'react';
import { toast } from 'sonner';
import servicio, { type CatalogoCaja, type OpcionesCaja, type PoliticaCaja } from '@/app/services/cajasParametrizacionService';
import { useInventarioRealtime } from '@/app/hooks/inventario/useInventarioRealtime';
import { mensajeError } from '../cajas/cajasUtils';

const SIN_OPCIONES: OpcionesCaja = { sucursales: [], puntosVenta: [], usuarios: [], roles: [] };

/** Datos de la pantalla de parametrización de cajas: catálogo, opciones de alcance, políticas e historial. */
export function useParametrizacionCajas() {
  const [catalogo, setCatalogo] = React.useState<CatalogoCaja | null>(null);
  const [opciones, setOpciones] = React.useState<OpcionesCaja>(SIN_OPCIONES);
  const [politicas, setPoliticas] = React.useState<PoliticaCaja[]>([]);
  const [cargando, setCargando] = React.useState(true);
  const [error, setError] = React.useState('');
  /** undefined = modal cerrado; null = política nueva. */
  const [edicion, setEdicion] = React.useState<PoliticaCaja | null | undefined>(undefined);
  const [historial, setHistorial] = React.useState<PoliticaCaja[] | null>(null);
  const [cambio, setCambio] = React.useState<PoliticaCaja | null>(null);
  const [motivo, setMotivo] = React.useState('');
  /** Modal «PIN de supervisores»: undefined = cerrado; '' = todas las políticas; código = esa política. */
  const [pinSupervisores, setPinSupervisores] = React.useState<string | undefined>(undefined);
  const [guardando, setGuardando] = React.useState(false);

  const cargar = React.useCallback((): Promise<void> => Promise.all([servicio.catalogo(), servicio.opciones(), servicio.listar()])
    .then(([cat, ops, lista]) => {
      setCatalogo(cat);
      setOpciones(ops);
      setPoliticas(lista);
      setError('');
    })
    .catch((err) => {
      setError(mensajeError(err, 'No se pudo cargar la parametrización de cajas.'));
    })
    .finally(() => { setCargando(false); }), []);

  React.useEffect(() => { void cargar(); }, [cargar]);
  useInventarioRealtime((evento) => { if (evento?.scopes?.includes('cajas')) return cargar(); });

  const verHistorial = async (politica: PoliticaCaja) => {
    try {
      setHistorial(await servicio.historial(politica.codigo));
    } catch (err) {
      toast.error(mensajeError(err, 'No se pudo cargar el historial.'));
    }
  };

  const pedirCambioEstado = (politica: PoliticaCaja) => { setMotivo(''); setCambio(politica); };

  const confirmarCambioEstado = async () => {
    if (!cambio) return;
    setGuardando(true);
    try {
      await servicio.cambiarEstado(cambio.codigo, cambio.version, cambio.estado === 'ACTIVO' ? 'INACTIVO' : 'ACTIVO', motivo);
      toast.success('Estado actualizado.');
      setCambio(null);
      await cargar();
    } catch (err) {
      toast.error(mensajeError(err, 'No se pudo cambiar el estado.'));
    } finally {
      setGuardando(false);
    }
  };

  return {
    catalogo, opciones, politicas, cargando, error, cargar,
    edicion, setEdicion, historial, setHistorial, verHistorial,
    cambio, setCambio, motivo, setMotivo, guardando, pedirCambioEstado, confirmarCambioEstado,
    pinSupervisores, setPinSupervisores,
    /** Tras guardar: cierra el formulario, recarga y, si la política es nueva, abre el modal de PIN con su alcance. */
    alGuardarPolitica: async (codigo: string, nueva: boolean) => {
      setEdicion(undefined);
      await cargar();
      if (nueva) setPinSupervisores(codigo);
    },
  };
}

export type EstadoParametrizacionCajas = ReturnType<typeof useParametrizacionCajas>;

import { useCallback, useEffect, useMemo, useState } from 'react';
import { toast } from 'react-toastify';
import { perfilesUsuariosService, type PerfilesAgrupados, type PerfilUsuarioFila, type TipoPerfil } from '@/app/services/perfilesUsuariosService';
import { CAMPOS_PERSONAL, CAMPOS_CLIENTE, valoresIniciales, Props } from './perfilesUsuariosModalTipos';
import { useAjustarAlCambiar } from '../../hooks/useAjustarAlCambiar';

/**
 * Estado, efectos y acciones de PerfilesUsuariosModal. Las llamadas HTTP van por los servicios;
 * el componente solo pinta con lo que devuelve este hook.
 */
export function usePerfilesUsuariosModal(props: Props) {
  const { open, onChanged } = props;

  const [datos, setDatos] = useState<PerfilesAgrupados | null>(null);

  const [tipo, setTipo] = useState<TipoPerfil>('SUPER_ADMIN');

  const [busqueda, setBusqueda] = useState('');

  const [cargando, setCargando] = useState(false);

  const [guardando, setGuardando] = useState(false);

  const [editando, setEditando] = useState<PerfilUsuarioFila | null>(null);

  const [confirmacion, setConfirmacion] = useState<{ fila: PerfilUsuarioFila; accion: 'estado' | 'eliminar' } | null>(null);

  const [procesando, setProcesando] = useState(false);

  const [parametrizarEliminacion, setParametrizarEliminacion] = useState(false);

  const [form, setForm] = useState<Record<string, string>>({});


  const cargar = useCallback(async () => {
    setCargando(true);
    try {
      setDatos(await perfilesUsuariosService.listar());
    } catch (error) {
      toast.error((error as Error)?.message || 'No se pudieron cargar los perfiles.');
    } finally {
      setCargando(false);
    }
  }, []);


  // Al abrir: reinicia edición, confirmación y búsqueda durante el render (sin cascada desde el efecto).
  useAjustarAlCambiar([open], () => {
    if (open) { setEditando(null); setConfirmacion(null); setBusqueda(''); }
  }, { incluirMontaje: true });
  useEffect(() => {
    if (!open) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- carga asíncrona compartida con acciones y tiempo real: marca la carga al iniciar y escribe el resultado al resolver; el efecto solo dispara la petición (reescribirlo cambiaría cuándo se pide)
    void cargar();
  }, [open, cargar]);


  const filas = useMemo(() => {
    const q = busqueda.trim().toLowerCase();
    const lista = datos?.[tipo] ?? [];
    if (!q) return lista;
    return lista.filter((f) => `${f.nombre} ${f.apellido} ${f.documento} ${f.usuario?.correo ?? ''}`.toLowerCase().includes(q));
  }, [datos, tipo, busqueda]);


  const abrirEdicion = (fila: PerfilUsuarioFila) => {
    setEditando(fila);
    setForm(valoresIniciales(fila));
  };


  const guardar = async () => {
    if (!editando) return;
    const campos = (editando.tipo === 'CLIENTE' ? CAMPOS_CLIENTE : CAMPOS_PERSONAL).map((c) => c.clave);
    const cambios = Object.fromEntries(campos.map((c) => [c, form[c] ?? '']));
    setGuardando(true);
    try {
      await perfilesUsuariosService.actualizar(editando.tipo, editando.iud, cambios);
      toast.success('Perfil actualizado.');
      setEditando(null);
      await cargar();
      onChanged?.();
    } catch (error) {
      toast.error((error as Error)?.message || 'No se pudo guardar el perfil.');
    } finally {
      setGuardando(false);
    }
  };


  const ejecutarAccion = async () => {
    if (!confirmacion || procesando) return;
    const { fila, accion } = confirmacion;
    setProcesando(true);
    try {
      if (accion === 'eliminar') await perfilesUsuariosService.eliminar(fila.tipo, fila.iud);
      else await perfilesUsuariosService.cambiarEstado(fila.tipo, fila.iud, !fila.activo);
      toast.success(accion === 'eliminar' ? 'Perfil eliminado de la lista.' : fila.activo ? 'Perfil desactivado.' : 'Perfil reactivado.');
      setConfirmacion(null);
      await cargar();
      onChanged?.();
    } catch (error) {
      toast.error((error as Error)?.message || 'No se pudo completar la acción.');
    } finally {
      setProcesando(false);
    }
  };

  const esEliminar = confirmacion?.accion === 'eliminar';

  const etiquetaAccion = esEliminar ? 'Eliminar perfil' : confirmacion?.fila.activo ? 'Desactivar perfil' : 'Reactivar perfil';


  const camposForm = editando?.tipo === 'CLIENTE' ? CAMPOS_CLIENTE : CAMPOS_PERSONAL;

  return {
    cargar,
    filas,
    abrirEdicion,
    guardar,
    ejecutarAccion,
    esEliminar,
    etiquetaAccion,
    camposForm,
    datos,
    tipo,
    setTipo,
    busqueda,
    setBusqueda,
    cargando,
    guardando,
    editando,
    setEditando,
    confirmacion,
    setConfirmacion,
    procesando,
    parametrizarEliminacion,
    setParametrizarEliminacion,
    form,
    setForm,
  };
}

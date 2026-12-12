import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { useAjustarAlCambiar } from '@/app/hooks/useAjustarAlCambiar';
import { abrirAlerta, cerrarAlerta } from '@/app/utils/alertasTransaccion';
import {
  actualizarTipoPublicidad,
  crearTipoPublicidad,
  eliminarTipoPublicidad,
  listarTiposPublicidad,
  type TipoPublicidad,
} from '@/app/services/contenidoDestacadoService';
import {
  TIPO_PUBLICIDAD_VACIO,
  construirPayloadTipo,
  formularioDesdeTipo,
  idTipoPublicidad,
  validarPayloadTipo,
  type TipoPublicidadForm,
} from '@/app/services/tiposPublicidadFormulario';

/** Mensaje de un error desconocido, con respaldo. */
const mensajeDe = (err: unknown, respaldo: string): string =>
  (err as { message?: string } | null | undefined)?.message || respaldo;

/**
 * CRUD del catálogo de tipos de publicidad.
 * @param open Indica si el diálogo está abierto; al abrir se recarga el catálogo.
 * @param onCatalogoActualizado Aviso tras guardar o eliminar.
 */
export function useTiposPublicidad(open: boolean, onCatalogoActualizado?: () => void) {
  const [tipos, setTipos] = useState<TipoPublicidad[]>([]);
  const [form, setForm] = useState<TipoPublicidadForm>(TIPO_PUBLICIDAD_VACIO);
  const [editandoId, setEditandoId] = useState('');
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [eliminandoId, setEliminandoId] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  /** Consulta el catálogo con promesas; los indicadores se encienden en `cargar` o, al abrir, en el ajuste de abajo. */
  const consultar = useCallback(() => listarTiposPublicidad()
    .then(setTipos)
    .catch((err: unknown) => setError(mensajeDe(err, 'No se pudo cargar el catalogo')))
    .finally(() => setLoading(false)), []);

  const cargar = useCallback(async () => {
    setLoading(true);
    setError('');
    await consultar();
  }, [consultar]);

  // Al abrir el diálogo se enciende la carga y se limpia el error durante el render (no en el efecto).
  useAjustarAlCambiar([open], () => {
    if (open) {
      setLoading(true);
      setError('');
    }
  }, { incluirMontaje: true });

  useEffect(() => {
    if (open) void consultar();
  }, [open, consultar]);

  const cancelarEdicion = (): void => {
    setEditandoId('');
    setForm(TIPO_PUBLICIDAD_VACIO);
  };

  const editar = (tipo: TipoPublicidad): void => {
    setEditandoId(idTipoPublicidad(tipo));
    setError('');
    setSuccess('');
    setForm(formularioDesdeTipo(tipo));
  };

  /** Crea o actualiza el tipo del formulario. */
  const handleSubmit = async (event: FormEvent): Promise<void> => {
    event.preventDefault();
    setSubmitting(true);
    setError('');
    setSuccess('');
    const alerta = abrirAlerta(editandoId ? 'Guardando cambios del tipo…' : 'Creando tipo…');

    try {
      const payload = construirPayloadTipo(form);
      const invalido = validarPayloadTipo(payload, Boolean(editandoId));
      if (invalido) throw new Error(invalido);

      if (editandoId) {
        await actualizarTipoPublicidad(editandoId, payload);
        setSuccess('Tipo actualizado.');
        cerrarAlerta(alerta, 'success', 'Tipo actualizado.');
      } else {
        await crearTipoPublicidad(payload);
        setSuccess('Tipo creado.');
        cerrarAlerta(alerta, 'success', 'Tipo creado.');
      }

      cancelarEdicion();
      await cargar();
      onCatalogoActualizado?.();
    } catch (err: unknown) {
      const mensaje = mensajeDe(err, 'No se pudo guardar el tipo');
      setError(mensaje);
      cerrarAlerta(alerta, 'error', mensaje);
    } finally {
      setSubmitting(false);
    }
  };

  /** Elimina un tipo tras confirmación. */
  const handleEliminar = async (tipo: TipoPublicidad): Promise<void> => {
    const id = idTipoPublicidad(tipo);
    if (!id) return;
    if (typeof window !== 'undefined' && !window.confirm(`¿Eliminar el tipo "${tipo.nombre}"?`)) return;

    setEliminandoId(id);
    setError('');
    setSuccess('');
    const alerta = abrirAlerta('Eliminando tipo…');

    try {
      await eliminarTipoPublicidad(id);
      if (editandoId === id) cancelarEdicion();
      setSuccess('Tipo eliminado.');
      cerrarAlerta(alerta, 'success', 'Tipo eliminado.');
      await cargar();
      onCatalogoActualizado?.();
    } catch (err: unknown) {
      const mensaje = mensajeDe(err, 'No se pudo eliminar el tipo');
      setError(mensaje);
      cerrarAlerta(alerta, 'error', mensaje);
    } finally {
      setEliminandoId('');
    }
  };

  return {
    tipos,
    form,
    setForm,
    editandoId,
    loading,
    submitting,
    eliminandoId,
    error,
    success,
    cancelarEdicion,
    editar,
    handleSubmit,
    handleEliminar,
  };
}

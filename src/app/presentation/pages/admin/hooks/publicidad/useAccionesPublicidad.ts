import React, { useEffect, useRef, useState } from 'react';
import { type Publicidad, type PublicidadForm } from '@/app/presentation/components/admin/publicidadFormTypes';
import { abrirAlerta, cerrarAlerta } from '@/app/utils/alertasTransaccion';
import { renombrarEtiquetaPublicidad, listarEtiquetasPublicidad, getPublicidadImageUrls } from '@/app/services/contenidoDestacadoService';
import { deleteApi, putApi, postApi, putApi2 } from '@/app/services/admin/publicidadPanelService';
import { stripHtml, SAVE_URL, UPDATE_URL, DELETE_URL, emptyForm, getPublicidadId, appendPublicidadFields } from '../publicidadPanelTipos';
import { construirCuerpoPublicidad, formularioDesdeRegistro } from './publicidadPanelPayload';

type Opciones = {
  form: PublicidadForm;
  setForm: React.Dispatch<React.SetStateAction<PublicidadForm>>;
  editandoId: string;
  setEditandoId: (id: string) => void;
  setImagenesActuales: (urls: string[]) => void;
  setEtiquetaNueva: (nueva: boolean) => void;
  setPrioridadTocada: (tocada: boolean) => void;
  setFormularioAbierto: (abierto: boolean) => void;
  etiquetasExistentes: string[];
  setEtiquetasServidor: (etiquetas: string[]) => void;
  setError: (mensaje: string) => void;
  setSuccess: (mensaje: string) => void;
  fetchData: () => Promise<void>;
};

/** Acciones sobre los registros: abrir el formulario, guardar, activar, eliminar y renombrar etiquetas. */
export function useAccionesPublicidad({ form, setForm, editandoId, setEditandoId, setImagenesActuales, setEtiquetaNueva, setPrioridadTocada, setFormularioAbierto, etiquetasExistentes, setEtiquetasServidor, setError, setSuccess, fetchData }: Opciones) {
  const [submitting, setSubmitting] = useState(false);
  const [updatingId, setUpdatingId] = useState('');
  const [eliminandoId, setEliminandoId] = useState('');
  const [renombrandoEtiqueta, setRenombrandoEtiqueta] = useState(false);
  // Registros con un borrado o un cambio de estado en curso.
  const eliminandoRef = useRef(new Set<string>());
  const actualizandoRef = useRef(new Set<string>());
  // Registro en edición al momento de responder (no al pulsar el botón).
  const editandoRef = useRef(editandoId);
  useEffect(() => { editandoRef.current = editandoId; });

  /** Carga un registro existente en el formulario para editarlo. */
  const editarRegistro = (pub: Publicidad): void => {
    const id = getPublicidadId(pub);
    if (!id) return;

    setError('');
    setSuccess('');
    setEditandoId(id);
    setImagenesActuales(getPublicidadImageUrls(pub));
    // Si la etiqueta del registro ya no está en el listado, se edita como texto libre.
    setEtiquetaNueva(!etiquetasExistentes.includes(String(pub.etiqueta || '').trim()));
    setForm(formularioDesdeRegistro(pub));

    setFormularioAbierto(true);
  };

  /** Alta nueva: formulario limpio dentro del modal. */
  const abrirNuevo = (): void => {
    setError('');
    setSuccess('');
    setEditandoId('');
    setImagenesActuales([]);
    setEtiquetaNueva(false);
    setPrioridadTocada(false);
    setForm(emptyForm);
    setFormularioAbierto(true);
  };

  const cancelarEdicion = (): void => {
    setFormularioAbierto(false);
    setEditandoId('');
    setImagenesActuales([]);
    setEtiquetaNueva(false);
    setForm(emptyForm);
    setError('');
    setSuccess('');
  };

  /**
   * Renombra la etiqueta seleccionada. El nuevo valor reemplaza al anterior en
   * todos los registros que lo usaban, para que ninguno quede desactualizado.
   */
  const handleRenombrarEtiqueta = async (): Promise<void> => {
    const actual = form.etiqueta.trim();
    if (!actual) return;

    const nueva = typeof window !== 'undefined'
      ? window.prompt(`Nuevo nombre para la etiqueta "${actual}":`, actual)
      : null;
    if (nueva === null) return;

    const destino = nueva.trim();
    if (!destino || destino === actual) return;

    setRenombrandoEtiqueta(true);
    setError('');
    setSuccess('');
    const alerta = abrirAlerta('Renombrando etiqueta…');

    try {
      const respuesta = await renombrarEtiquetaPublicidad(actual, destino);
      // Solo si el formulario sigue con la etiqueta renombrada: pudo abrirse otro registro entretanto.
      setForm((prev) => (prev.etiqueta.trim() === actual ? { ...prev, etiqueta: destino } : prev));
      setEtiquetasServidor(await listarEtiquetasPublicidad());
      const mensaje = respuesta?.msg || 'Etiqueta actualizada.';
      setSuccess(mensaje);
      cerrarAlerta(alerta, 'success', mensaje);
      await fetchData();
    } catch (err) {
      const mensaje = (err as Error | null)?.message || 'No se pudo renombrar la etiqueta';
      setError(mensaje);
      cerrarAlerta(alerta, 'error', mensaje);
    } finally {
      setRenombrandoEtiqueta(false);
    }
  };

  const handleEliminar = async (pub: Publicidad): Promise<void> => {
    const id = getPublicidadId(pub);
    if (!id) return;

    if (eliminandoRef.current.has(id)) return;
    const etiqueta = pub.etiqueta || stripHtml(pub.tittle) || 'este registro';
    if (typeof window !== 'undefined' && !window.confirm(`¿Eliminar "${etiqueta}"? Esta accion no se puede deshacer.`)) {
      return;
    }

    eliminandoRef.current.add(id);
    setEliminandoId(id);
    setError('');
    setSuccess('');
    const alerta = abrirAlerta('Eliminando publicidad…');

    try {
      await deleteApi(DELETE_URL, id);
      if (editandoRef.current === id) cancelarEdicion();
      setSuccess('Publicidad eliminada correctamente.');
      cerrarAlerta(alerta, 'success', 'Publicidad eliminada correctamente.');
      await fetchData();
    } catch (err) {
      const mensaje = (err as Error).message || 'Error al eliminar';
      setError(mensaje);
      cerrarAlerta(alerta, 'error', mensaje);
    } finally {
      eliminandoRef.current.delete(id);
      setEliminandoId((actual) => (actual === id ? Array.from(eliminandoRef.current).pop() ?? '' : actual));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    setSuccess('');
    const alerta = abrirAlerta(editandoId ? 'Guardando cambios…' : 'Creando publicidad…');

    try {
      const body = await construirCuerpoPublicidad(form, editandoId);

      if (editandoId) {
        await putApi(UPDATE_URL, editandoId, body);
      } else {
        await postApi(SAVE_URL, body);
      }

      const mensaje = editandoId
        ? 'Publicidad actualizada correctamente.'
        : 'Publicidad guardada correctamente.';
      setSuccess(mensaje);
      cerrarAlerta(alerta, 'success', mensaje);
      setFormularioAbierto(false);
      setEditandoId('');
      setImagenesActuales([]);
      setForm(emptyForm);
      await fetchData();
    } catch (err) {
      const mensaje = (err as Error).message || 'Error al guardar';
      setError(mensaje);
      cerrarAlerta(alerta, 'error', mensaje);
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleEstado = async (pub: Publicidad) => {
    const id = getPublicidadId(pub);
    if (!id || actualizandoRef.current.has(id)) return;

    actualizandoRef.current.add(id);
    setUpdatingId(id);
    setError('');
    setSuccess('');
    const alerta = abrirAlerta(pub.estado ? 'Desactivando publicidad…' : 'Activando publicidad…');

    try {
      const body = new FormData();
      appendPublicidadFields(body, pub, pub.estado !== true);
      await putApi2(UPDATE_URL, id, body);
      const mensaje = pub.estado ? 'Publicidad desactivada.' : 'Publicidad activada.';
      setSuccess(mensaje);
      cerrarAlerta(alerta, 'success', mensaje);
      await fetchData();
    } catch (err) {
      const mensaje = (err as Error).message || 'Error al actualizar estado';
      setError(mensaje);
      cerrarAlerta(alerta, 'error', mensaje);
    } finally {
      actualizandoRef.current.delete(id);
      setUpdatingId((actual) => (actual === id ? Array.from(actualizandoRef.current).pop() ?? '' : actual));
    }
  };

  return {
    editarRegistro,
    abrirNuevo,
    cancelarEdicion,
    handleRenombrarEtiqueta,
    handleEliminar,
    handleSubmit,
    handleToggleEstado,
    submitting,
    updatingId,
    eliminandoId,
    renombrandoEtiqueta,
  };
}

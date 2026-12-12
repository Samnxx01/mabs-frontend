/** @module Estado, efectos y feedback de SociedadesCorporativas. Delega reglas y persistencia al servicio de dominio. */
import { cargarSociedadesCorporativas, prepararEdicionSociedad, guardarSociedadCorporativa, identificarBajaSociedad, eliminarSociedadCorporativa, etiquetaTipoSociedad, type SociedadUsuario, type TipoSociedadCatalogo } from '@/app/services/admin/sociedadesCorporativasDominioService';
import React, { useEffect, useState } from 'react';
import { useCorporativoRealtime } from '@/app/realtime/useCorporativoRealtime';
import { toast } from 'react-toastify';
const emptyForm = { nombre_sociedad: '', tipo_sociedad: '' };

export function useSociedadesCorporativas() {

  const [sociedades, setSociedades] = useState<SociedadUsuario[]>([]);
  const [tiposSociedad, setTiposSociedad] = useState<TipoSociedadCatalogo[]>([]);
  const [form, setForm] = useState({ ...emptyForm });
  const [editingId, setEditingId] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState('');

  const fetchData = async () => {
    setLoading(true);
    try {
      const data = await cargarSociedadesCorporativas();
      setTiposSociedad(data.tiposSociedad);
      setSociedades(data.sociedades);
    } catch (err: unknown) {
      setSociedades([]);
      toast.error((err as { message?: string } | null)?.message || 'Error al cargar las sociedades');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- fetchData es también el refresco por tiempo real y marca loading al iniciar; al montar la lectura debe arrancar aquí.
    void fetchData();
  }, []);

  useCorporativoRealtime(() => fetchData(), ['sociedades']);

  const cancelarEdicion = () => {
    setEditingId('');
    setForm({ ...emptyForm });
  };

  const iniciarEdicion = (sociedad: SociedadUsuario) => {
    try {
      const edicion = prepararEdicionSociedad(sociedad);
      setEditingId(edicion.id);
      setForm(edicion.form);
    } catch (error) { toast.error(error instanceof Error ? error.message : 'Error al preparar la edicion'); }
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setSubmitting(true);
    try {
      await guardarSociedadCorporativa(editingId, form);
      toast.success(editingId ? 'Sociedad actualizada correctamente' : 'Sociedad registrada correctamente');
      cancelarEdicion();
      await fetchData();
    } catch (err: unknown) {
      toast.error((err as { message?: string } | null)?.message || 'Error al guardar la sociedad');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (sociedad: SociedadUsuario) => {
    let id: string;
    try { id = identificarBajaSociedad(sociedad); }
    catch (error) { toast.error(error instanceof Error ? error.message : 'Error al eliminar'); return; }
    if (!id || !window.confirm(`¿Eliminar la sociedad "${sociedad.nombre_sociedad}"?`)) return;
    setDeletingId(id);
    try {
      await eliminarSociedadCorporativa(sociedad);
      toast.success('Sociedad eliminada correctamente');
      if (editingId === id) cancelarEdicion();
      await fetchData();
    } catch (err: unknown) {
      toast.error((err as { message?: string } | null)?.message || 'Error al eliminar la sociedad');
    } finally {
      setDeletingId('');
    }
  };

  const tipoLabel = (sociedad: SociedadUsuario) => etiquetaTipoSociedad(sociedad, tiposSociedad);

  
  return {
    sociedades,
    tiposSociedad,
    form,
    setForm,
    editingId,
    loading,
    submitting,
    deletingId,
    cancelarEdicion,
    iniciarEdicion,
    handleSubmit,
    handleDelete,
    tipoLabel,
  };
}

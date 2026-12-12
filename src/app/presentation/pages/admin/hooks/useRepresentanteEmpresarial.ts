import React, { useEffect, useState } from 'react';
import { useCorporativoRealtime } from '@/app/realtime/useCorporativoRealtime';
import { useEventoRealtime } from '@/app/realtime/useEventoRealtime';
import { toast } from 'react-toastify';
import { resolveApiEntityId } from '@/app/utils/normalizeMongoId';
import { getConfigListarRepresenteEmpresarial, getPerfilSeguridadTipoDocumentos, getPerfilSeguridadListarTipoNacionalidad, getPerfilSeguridadListarTipoPrefijo, postConfiguracionParametrizacionRepresentante, putConfiguracionParametrizacionRepresentante, deleteConfiguracionParametrizacionRepresentante } from '@/app/services/admin/representanteEmpresarialService';
import { emptyRepresentativeForm } from './representanteEmpresarialTipos';

/**
 * Estado, efectos y acciones de RepresentanteEmpresarial. Las llamadas HTTP van por los servicios;
 * el componente solo pinta con lo que devuelve este hook.
 */
export function useRepresentanteEmpresarial() {
  const [data, setData] = useState<any>(null);

  const [loading, setLoading] = useState(true);

  const [error, setError] = useState('');


  const [form, setForm] = useState({ ...emptyRepresentativeForm });

  const [submitting, setSubmitting] = useState(false);


  const [isUpdateModalOpen, setIsUpdateModalOpen] = useState(false);

  const [updating, setUpdating] = useState(false);

  const [deleting, setDeleting] = useState(false);

  const [updateForm, setUpdateForm] = useState({ ...emptyRepresentativeForm });

  const [representanteSeleccionadoId, setRepresentanteSeleccionadoId] = useState('');


  const [tiposDocumento, setTiposDocumento] = useState<any[]>([]);

  const [nacionalidades, setNacionalidades] = useState<any[]>([]);

  const [prefijos, setPrefijos] = useState<any[]>([]);

  const [loadingParams, setLoadingParams] = useState(true);


  const representantes = Array.isArray(data?.representantes) ? data.representantes : [];

  const representanteSeleccionado = representantes.find(
    (rep: any) => resolveApiEntityId(rep) === representanteSeleccionadoId,
  );

  const puedeModificarSeleccionado = representanteSeleccionado?.puedeModificar
    ?? representanteSeleccionado?.esPropio !== false;

  const puedeEliminarSeleccionado = representanteSeleccionado?.puedeEliminar
    ?? representanteSeleccionado?.esPropio !== false;


  const cargarRepresentanteEnFormulario = (rep: any) => {
    if (!rep) {
      setUpdateForm({ ...emptyRepresentativeForm });
      return;
    }
    setUpdateForm({
      nombre_representante_legal: rep.nombre_representante_legal || '',
      cargo_representante_legal: rep.cargo_representante_legal || '',
      tipoDocument: rep.tipoDocument?.iud || rep.tipoDocument?._id || rep.tipoDocument || '',
      documentoidentidad: rep.documentoidentidad || '',
      correo_representante: rep.correo_representante || '',
      telefono_representante: rep.telefono_representante || '',
      nacionalidads: rep.nacionalidads?.iud || rep.nacionalidads?._id || rep.nacionalidads || '',
      prefijo: rep.prefijo?.iud || rep.prefijo?._id || rep.prefijo || '',
    });
  };


  const seleccionarRepresentante = (id: string) => {
    const representante = representantes.find((rep: any) => resolveApiEntityId(rep) === id);
    setRepresentanteSeleccionadoId(id);
    cargarRepresentanteEnFormulario(representante);
  };


  const refreshRepresentantes = async () => {
    const res = await getConfigListarRepresenteEmpresarial();

    setData(res);

    if (res?.representantes?.length > 0) {
      const seleccionadoActual = res.representantes.find(
        (rep: any) => resolveApiEntityId(rep) === representanteSeleccionadoId,
      );
      const rep = seleccionadoActual || res.representantes[0];
      setRepresentanteSeleccionadoId(resolveApiEntityId(rep));
      cargarRepresentanteEnFormulario(rep);
      return;
    }

    setUpdateForm({ ...emptyRepresentativeForm });
    setRepresentanteSeleccionadoId('');
  };


  useCorporativoRealtime(async () => {
    const res = await getConfigListarRepresenteEmpresarial();
    setData(res);
    const sigueExistiendo = (res?.representantes || []).some(
      (rep: any) => resolveApiEntityId(rep) === representanteSeleccionadoId,
    );
    // Solo se recarga el formulario si el seleccionado ya no existe; asi no se pisa una edicion en curso.
    if (!sigueExistiendo) await refreshRepresentantes();
  }, ['representantes']);


  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      setError('');
      try {
        await refreshRepresentantes();
      } catch (err: any) {
        setError(err.message || 'Error al cargar datos');
      } finally {
        setLoading(false);
      }
    };

    void fetchData();
  }, []);


  useEffect(() => {
    const fetchParams = async () => {
      setLoadingParams(true);
      try {
        const [tiposDoc, nacionalidadesRes, prefijosRes] = await Promise.all([
          getPerfilSeguridadTipoDocumentos(),
          getPerfilSeguridadListarTipoNacionalidad(),
          getPerfilSeguridadListarTipoPrefijo(),
        ]);
        setTiposDocumento(tiposDoc?.tipos || []);
        setNacionalidades(nacionalidadesRes?.nacionalidades || []);
        setPrefijos(prefijosRes?.prefijos || []);
      } catch (err) {
        console.error(err);
      } finally {
        setLoadingParams(false);
      }
    };

    void fetchParams();
  }, []);

  // Catálogos de perfil cambiados por el admin: solo se actualizan las listas, no los formularios.
  useEventoRealtime('catalogosPerfil', () => {
    void Promise.all([
      getPerfilSeguridadTipoDocumentos(),
      getPerfilSeguridadListarTipoNacionalidad(),
      getPerfilSeguridadListarTipoPrefijo(),
    ]).then(([tiposDoc, nacionalidadesRes, prefijosRes]) => {
      setTiposDocumento(tiposDoc?.tipos || []);
      setNacionalidades(nacionalidadesRes?.nacionalidades || []);
      setPrefijos(prefijosRes?.prefijos || []);
    }).catch(() => undefined);
  });


  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };


  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await postConfiguracionParametrizacionRepresentante(form);
      toast.success('Representante registrado exitosamente');
      setForm({ ...emptyRepresentativeForm });
      await refreshRepresentantes();
    } catch (err: any) {
      toast.error(err.message || 'Error al registrar representante');
    } finally {
      setSubmitting(false);
    }
  };


  const handleUpdateChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setUpdateForm({ ...updateForm, [e.target.name]: e.target.value });
  };


  const handleUpdateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!representanteSeleccionadoId || !puedeModificarSeleccionado) {
      toast.error('No tienes permiso para actualizar este representante');
      return;
    }

    setUpdating(true);
    try {
      await putConfiguracionParametrizacionRepresentante(representanteSeleccionadoId, updateForm);
      toast.success('Los datos del representante han sido actualizados exitosamente');
      setIsUpdateModalOpen(false);
      await refreshRepresentantes();
    } catch (err: any) {
      toast.error('Error al actualizar los datos');
    } finally {
      setUpdating(false);
    }
  };


  const handleDelete = async () => {
    if (!representanteSeleccionadoId || !puedeEliminarSeleccionado) {
      toast.error('Solo puedes eliminar tu propio representante');
      return;
    }
    if (!window.confirm('¿Eliminar el representante actual? Esta acción realiza una baja lógica.')) return;
    setDeleting(true);
    try {
      await deleteConfiguracionParametrizacionRepresentante(representanteSeleccionadoId);
      toast.success('Representante eliminado correctamente');
      setIsUpdateModalOpen(false);
      setForm({ ...emptyRepresentativeForm });
      await refreshRepresentantes();
    } catch (err: any) {
      toast.error(err.message || 'Error al eliminar el representante');
    } finally {
      setDeleting(false);
    }
  };


  const getDocLabel = () => tiposDocumento.find((t) => t.iud === updateForm.tipoDocument)?.nombreDocumento || '';

  const getNacLabel = () => nacionalidades.find((n) => n.iud === updateForm.nacionalidads)?.naciondalidadss || '';

  const getPrefLabel = () => prefijos.find((p) => p.iud === updateForm.prefijo)?.prefijoTelefonicoPais || '';

  return {
    representantes,
    representanteSeleccionado,
    puedeModificarSeleccionado,
    puedeEliminarSeleccionado,
    seleccionarRepresentante,
    handleChange,
    handleSubmit,
    handleUpdateChange,
    handleUpdateSubmit,
    handleDelete,
    getDocLabel,
    getNacLabel,
    getPrefLabel,
    data,
    loading,
    error,
    form,
    setForm,
    submitting,
    isUpdateModalOpen,
    setIsUpdateModalOpen,
    updating,
    deleting,
    updateForm,
    setUpdateForm,
    representanteSeleccionadoId,
    tiposDocumento,
    nacionalidades,
    prefijos,
    loadingParams,
  };
}

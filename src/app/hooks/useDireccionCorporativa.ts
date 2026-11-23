/** @module Estado, efectos y feedback de DireccionCorporativa. Delega reglas y persistencia al servicio de dominio. */
import { cargarDireccionCorporativa, cargarCatalogosDireccion, formularioDireccionCorporativa, ciudadesDepartamento, crearDireccionCorporativa, actualizarDireccionCorporativa, etiquetasDireccionCorporativa } from '@/app/services/admin/direccionCorporativaDominioService';
import React, { useEffect, useRef, useState } from 'react';
import { useCorporativoRealtime } from '@/app/realtime/useCorporativoRealtime';
import { toast } from 'react-toastify';

export function useDireccionCorporativa() {

  const [activeAddress, setActiveAddress] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const [form, setForm] = useState({
    paisId: '', depId: '', ciudadId: '', prefijoId: '',
    telefono_empresa: '', correo_empresa: '', horario_atencion: '',
  });

  const [updateForm, setUpdateForm] = useState({
    paisId: '', depId: '', ciudadId: '', prefijoId: '',
    depObjectId: '', ciudadObjectId: '', prefijoObjectId: '',
    telefono_empresa: '', correo_empresa: '', horario_atencion: '',
  });

  const [submitting, setSubmitting] = useState(false);
  const [updating, setUpdating] = useState(false);
  const [isUpdateModalOpen, setIsUpdateModalOpen] = useState(false);
  const isUpdateModalOpenRef = useRef(false);
  isUpdateModalOpenRef.current = isUpdateModalOpen;

  const [paises, setPaises] = useState<any[]>([]);
  const [departamentos, setDepartamentos] = useState<any[]>([]);
  const [ciudades, setCiudades] = useState<any[]>([]);
  const [ciudadesUpdate, setCiudadesUpdate] = useState<any[]>([]);
  const [prefijos, setPrefijos] = useState<any[]>([]);
  const [, setLoadingParams] = useState(true);

  // `silent`: recarga por aviso en tiempo real; no muestra el spinner ni pisa lo que se escribe en el modal.
  const fetchDirecciones = async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const direccion = await cargarDireccionCorporativa();
      const lista = direccion ? [direccion] : [];

      if (lista.length > 0) {
        const dir = lista[0];
        setActiveAddress(dir);
        if (!(silent && isUpdateModalOpenRef.current)) prepararUpdateForm(dir);
      } else {
        setActiveAddress(null);
      }
    } catch (err) {
    } finally {
      if (!silent) setLoading(false);
    }
  };

  const prepararUpdateForm = (dir: any) => setUpdateForm(formularioDireccionCorporativa(dir));

  useEffect(() => {
    const fetchParams = async () => {
      setLoadingParams(true);
      try {
        const catalogos = await cargarCatalogosDireccion();
        setPaises(catalogos.paises);
        setDepartamentos(catalogos.departamentos);
        setPrefijos(catalogos.prefijos);
      } catch (err) {
        console.error('❌ Error al cargar parámetros:', err);
        toast.error('Error al cargar parámetros');
      } finally {
        setLoadingParams(false);
        fetchDirecciones();
      }
    };
    fetchParams();
  }, []);

  // Tiempo real: otra sesión guardó o actualizó la dirección (scope `perfil`) → se vuelve a consultar con este JWT.
  useCorporativoRealtime(() => fetchDirecciones(true), ['perfil']);

  useEffect(() => {
    if (!form.depId) {
      setCiudades([]);
      return;
    }
    setCiudades(ciudadesDepartamento(departamentos, form.depId));
  }, [form.depId, departamentos]);

  useEffect(() => {
    if (!updateForm.depId) {
      setCiudadesUpdate([]);
      return;
    }
    setCiudadesUpdate(ciudadesDepartamento(departamentos, updateForm.depId));
  }, [updateForm.depId, departamentos]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await crearDireccionCorporativa(form);

      if (res.ok || res.msg) {
        toast.success('✅ Dirección guardada correctamente');

        if (res.direccion) {

          const direccionEnriquecida = res.direccion;
          setActiveAddress(direccionEnriquecida);
          prepararUpdateForm(direccionEnriquecida);
        }

        setForm({
          paisId: '',
          depId: '',
          ciudadId: '',
          prefijoId: '',
          telefono_empresa: '',
          correo_empresa: '',
          horario_atencion: '',
        });

        await fetchDirecciones();
      }
    } catch (err: any) {
      console.error('❌ Error al guardar dirección:', err);
      toast.error(err.message || 'Error al guardar');
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpdateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setUpdating(true);
    try {
      await actualizarDireccionCorporativa(activeAddress, updateForm);

      toast.success('✅ Dirección actualizada correctamente');
      setIsUpdateModalOpen(false);

      await fetchDirecciones();
    } catch (err: any) {
      console.error('❌ Error al actualizar dirección:', err);
      toast.error(err.message || 'Error al actualizar');
    } finally {
      setUpdating(false);
    }
  };

  const etiquetas = etiquetasDireccionCorporativa(activeAddress, departamentos, prefijos);

  
  return {
    activeAddress,
    loading,
    form,
    setForm,
    updateForm,
    setUpdateForm,
    submitting,
    updating,
    isUpdateModalOpen,
    setIsUpdateModalOpen,
    paises,
    departamentos,
    ciudades,
    ciudadesUpdate,
    prefijos,
    handleSubmit,
    handleUpdateSubmit,
    etiquetas,
  };
}

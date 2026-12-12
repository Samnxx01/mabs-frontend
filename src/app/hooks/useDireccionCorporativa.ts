/** @module Estado, efectos y feedback de DireccionCorporativa. Delega reglas y persistencia al servicio de dominio. */
import { cargarDireccionCorporativa, cargarCatalogosDireccion, formularioDireccionCorporativa, type DireccionCorporativaRegistro, ciudadesDepartamento, crearDireccionCorporativa, actualizarDireccionCorporativa, etiquetasDireccionCorporativa } from '@/app/services/admin/direccionCorporativaDominioService';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useCorporativoRealtime } from '@/app/realtime/useCorporativoRealtime';
import { toast } from 'react-toastify';

/** Catálogos de ubicación y prefijos tal como los entrega el servicio de dominio. */
type CatalogosDireccion = Awaited<ReturnType<typeof cargarCatalogosDireccion>>;

export function useDireccionCorporativa() {

  const [activeAddress, setActiveAddress] = useState<DireccionCorporativaRegistro | null>(null);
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
  useEffect(() => { isUpdateModalOpenRef.current = isUpdateModalOpen; }); // Última versión, guardada en un efecto y no durante el render.

  const [paises, setPaises] = useState<CatalogosDireccion['paises']>([]);
  const [departamentos, setDepartamentos] = useState<CatalogosDireccion['departamentos']>([]);
  const [prefijos, setPrefijos] = useState<CatalogosDireccion['prefijos']>([]);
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
    } catch {
    } finally {
      if (!silent) setLoading(false);
    }
  };

  const prepararUpdateForm = (dir: DireccionCorporativaRegistro) => setUpdateForm(formularioDireccionCorporativa(dir));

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
    // eslint-disable-next-line react-hooks/exhaustive-deps -- Carga inicial única al montar; fetchDirecciones se recrea en cada render.
  }, []);

  // Tiempo real: otra sesión guardó o actualizó la dirección (scope `perfil`) → se vuelve a consultar con este JWT.
  useCorporativoRealtime(() => fetchDirecciones(true), ['perfil']);

  // Las ciudades se derivan del departamento elegido: no necesitan estado propio ni un efecto.
  const ciudades = useMemo<ReturnType<typeof ciudadesDepartamento>>(
    () => (form.depId ? ciudadesDepartamento(departamentos, form.depId) : []),
    [form.depId, departamentos],
  );
  const ciudadesUpdate = useMemo<ReturnType<typeof ciudadesDepartamento>>(
    () => (updateForm.depId ? ciudadesDepartamento(departamentos, updateForm.depId) : []),
    [updateForm.depId, departamentos],
  );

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
    } catch (err: unknown) {
      console.error('❌ Error al guardar dirección:', err);
      toast.error((err as { message?: string } | null)?.message || 'Error al guardar');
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
    } catch (err: unknown) {
      console.error('❌ Error al actualizar dirección:', err);
      toast.error((err as { message?: string } | null)?.message || 'Error al actualizar');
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

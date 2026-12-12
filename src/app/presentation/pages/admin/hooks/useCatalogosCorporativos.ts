import React, { useCallback, useEffect, useState } from 'react';
import { toast } from 'react-toastify';
import { type CatalogoCorporativo, catalogoCorporativoService } from '@/app/services/catalogoCorporativoService';
import { useCorporativoRealtime } from '@/app/realtime/useCorporativoRealtime';

/**
 * Estado, efectos y acciones de CatalogosCorporativos. Las llamadas HTTP van por los servicios;
 * el componente solo pinta con lo que devuelve este hook.
 */
export function useCatalogosCorporativos() {
  const [catalogos, setCatalogos] = useState<CatalogoCorporativo[]>([]);

  const [loading, setLoading] = useState(false);

  const [seeding, setSeeding] = useState(false);

  const [submitting, setSubmitting] = useState(false);


  // Formulario nuevo catálogo
  const [showForm, setShowForm] = useState(false);

  const [tipo_comprador, setTipoComprador] = useState('');

  const [sigla, setSigla] = useState('');


  // Edición
  const [editItem, setEditItem] = useState<CatalogoCorporativo | null>(null);


  const cargarCatalogos = useCallback(async () => {
    setLoading(true);
    try {
      const res = await catalogoCorporativoService.listar();
      setCatalogos(res?.data ?? []);
    } catch (error: unknown) {
      toast.error((error as Error)?.message || 'Error cargando catálogos');
    } finally {
      setLoading(false);
    }
  }, []);


  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- carga asíncrona compartida con acciones y tiempo real: marca la carga al iniciar y escribe el resultado al resolver; el efecto solo dispara la petición (reescribirlo cambiaría cuándo se pide)
    void cargarCatalogos();
  }, [cargarCatalogos]);

  // Catálogos cambiados en otra sesión: se actualiza la lista sin indicador de carga; el formulario no se toca.
  useCorporativoRealtime(async () => {
    const res = await catalogoCorporativoService.listar();
    setCatalogos(res?.data ?? []);
  }, ['catalogos']);


  const handleInicializar = async () => {
    setSeeding(true);
    try {
      const res = await catalogoCorporativoService.inicializarDefaults();
      toast.success(res?.msg || 'Catálogos por defecto inicializados');
      void cargarCatalogos();
    } catch (error: unknown) {
      toast.error((error as Error)?.message || 'Error al inicializar');
    } finally {
      setSeeding(false);
    }
  };


  const handleCrear = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await catalogoCorporativoService.crear({ tipo_comprador, sigla });
      if (res?.ok) {
        toast.success('Catálogo creado correctamente');
        if (res.defaultsGenerados?.length) {
          toast.info(`Se generaron ${res.defaultsGenerados.length} catálogo(s) por defecto automáticamente`);
        }
        setTipoComprador('');
        setSigla('');
        setShowForm(false);
        void cargarCatalogos();
      } else {
        toast.error(res?.msg || 'No se pudo crear el catálogo');
      }
    } catch (error: unknown) {
      toast.error((error as Error)?.message || 'Error al crear catálogo');
    } finally {
      setSubmitting(false);
    }
  };


  const handleDesactivar = async (item: CatalogoCorporativo) => {
    if (!confirm(`¿Desactivar "${item.tipo_comprador}"?`)) return;
    try {
      const res = await catalogoCorporativoService.desactivar(item.iud);
      if (res?.ok) {
        toast.success('Catálogo desactivado');
        void cargarCatalogos();
      } else {
        toast.error(res?.msg || 'No se pudo desactivar');
      }
    } catch (error: unknown) {
      toast.error((error as Error)?.message || 'Error al desactivar');
    }
  };


  const defaults = catalogos.filter((c) => c.esDefault);

  const custom = catalogos.filter((c) => !c.esDefault);

  return {
    cargarCatalogos,
    handleInicializar,
    handleCrear,
    handleDesactivar,
    defaults,
    custom,
    catalogos,
    loading,
    seeding,
    submitting,
    showForm,
    setShowForm,
    tipo_comprador,
    setTipoComprador,
    sigla,
    setSigla,
    editItem,
    setEditItem,
  };
}
